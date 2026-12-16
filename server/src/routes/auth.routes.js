import { Router } from "express";
import bcrypt from "bcryptjs";
import User, { canStaffSignIn, publicUser } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { generateOtp, generateResetToken, minutesFromNow } from "../utils/otp.js";
import { sendOtpEmail, sendResetEmail } from "../utils/mailer.js";
import { requireAuth } from "../middleware/auth.js";
import { normalizeEmail, validNewPassword } from "../utils/credentials.js";

const router = Router();

const OTP_MINUTES = 10;
const RESET_MINUTES = 30;

async function deliverVerification(email, code, expires) {
  try {
    await sendOtpEmail(email, code);
    return true;
  } catch (error) {
    if (error.status !== 503) throw error;
    await User.clearOtp(email, code, expires);
    return false;
  }
}

// POST /api/auth/register { email, password }
router.post("/register", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !validNewPassword(password)) {
      return res.status(400).json({ error: "Enter a valid email and a password between 6 characters and 72 UTF-8 bytes" });
    }
    const passwordHash = await bcrypt.hash(password, 10);

    const code = generateOtp();
    const expires = minutesFromNow(OTP_MINUTES);
    const user = await User.register(normalizedEmail, passwordHash, code, expires);
    if (!user) {
      return res.status(409).json({ error: "An account with this email already exists. Sign in instead." });
    }

    const verificationSent = await deliverVerification(user.email, code, expires);
    res.status(201).json({ email: user.email, verificationSent });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/verify-otp { email, otpCode }
router.post("/verify-otp", async (req, res, next) => {
  try {
    const { email, otpCode } = req.body || {};
    const normalizedEmail = normalizeEmail(email);
    const code = typeof otpCode === "number" ? String(otpCode) : otpCode;
    if (!normalizedEmail || typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: "Enter your email and six-digit code" });
    }

    const user = await User.findByEmail(normalizedEmail);
    if (!user || !user.otpCode || !user.otpExpires) {
      return res.status(400).json({ error: "Invalid or expired code" });
    }
    if (user.otpExpires < new Date()) {
      return res.status(400).json({ error: "Code has expired. Request a new one." });
    }
    if (user.otpAttempts >= 5) {
      return res.status(400).json({ error: "Request a new verification code" });
    }
    if (user.otpCode !== code) {
      await User.recordOtpFailure(user.id, user.otpCode);
      return res.status(400).json({ error: "Incorrect code" });
    }

    const verifiedUser = await User.verifyOtp(user.id, code);
    if (!verifiedUser) {
      return res.status(400).json({ error: "Invalid or expired code" });
    }

    res.json({ message: "Email verified. You can now sign in." });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/resend-otp { email }  (body may also be a bare string per the frontend helper)
router.post("/resend-otp", async (req, res, next) => {
  try {
    const email = normalizeEmail(typeof req.body === "string" ? req.body : req.body?.email);
    if (!email) {
      return res.status(400).json({ error: "Valid email is required" });
    }

    const code = generateOtp();
    const expires = minutesFromNow(OTP_MINUTES);
    const user = await User.setOtp(email, code, expires);
    if (user && !(await deliverVerification(user.email, code, expires))) {
      return res.status(503).json({ error: "Could not send the verification email. Please try again." });
    }

    res.json({ message: "Check your inbox. Wait 30 seconds between requests and use the latest code." });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login { email, password }
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findByEmail(normalizedEmail);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    if (!canStaffSignIn(user)) {
      return res.status(403).json({
        error: "Verify your email before signing in.",
        code: "EMAIL_VERIFICATION_REQUIRED",
        email: user.email,
      });
    }

    const access_token = signToken(user);
    res.json({ access_token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Not found" });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const name = req.body?.name;
    if (typeof name !== "string" || name.trim().length > 80) {
      return res.status(400).json({ error: "Enter a display name of up to 80 characters" });
    }
    const user = await User.updateProfile(req.user.id, name.trim());
    if (!user) return res.status(404).json({ error: "Account not found" });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

router.delete("/me", requireAuth, async (req, res, next) => {
  try {
    if (req.body?.confirmation !== "DELETE") {
      return res.status(400).json({ error: "Type DELETE to confirm account deletion" });
    }
    if (!(await User.remove(req.user.id))) {
      return res.status(404).json({ error: "Account not found" });
    }
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password-request { email } (body may be a bare string)
router.post("/reset-password-request", async (req, res, next) => {
  try {
    const email = normalizeEmail(typeof req.body === "string" ? req.body : req.body?.email);
    if (!email) {
      return res.status(400).json({ error: "Valid email is required" });
    }

    const token = generateResetToken();
    const expires = minutesFromNow(RESET_MINUTES);
    const resendThreshold = new Date(expires.getTime() - 30_000);
    const user = await User.setResetToken(email, token, expires, resendThreshold);
    if (user) {
      try {
        await sendResetEmail(user.email, token, process.env.CLIENT_ORIGIN);
      } catch (error) {
        if (error.status !== 503) throw error;
        await User.clearResetToken(user.email, token);
      }
    }

    // Same response whether or not the account exists, to avoid leaking who's registered.
    res.json({ message: "If this email is registered, a reset link has been sent" });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password { resetToken, newPassword }
router.post("/reset-password", async (req, res, next) => {
  try {
    const { resetToken, newPassword } = req.body || {};
    if (typeof resetToken !== "string" || !/^[a-f0-9]{64}$/.test(resetToken) || !validNewPassword(newPassword)) {
      return res.status(400).json({ error: "Enter a valid reset link and a password between 6 characters and 72 UTF-8 bytes" });
    }

    const user = await User.findByResetToken(resetToken);
    if (!user || !user.resetTokenExpires || user.resetTokenExpires < new Date()) {
      return res.status(400).json({ error: "This reset link is invalid or has expired" });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    if (!(await User.resetPassword(user.id, resetToken, passwordHash))) {
      return res.status(400).json({ error: "This reset link is invalid or has expired" });
    }

    res.json({ message: "Password updated. You can now log in." });
  } catch (err) {
    next(err);
  }
});

export default router;
