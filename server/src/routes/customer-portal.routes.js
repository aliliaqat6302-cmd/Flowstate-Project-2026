import { createHmac } from "node:crypto";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { CustomerAccess } from "../models/CustomerAccess.js";
import { Branch } from "../models/entities.js";
import { normalizeEmail } from "../utils/credentials.js";
import { signCustomerToken, verifyCustomerToken } from "../utils/jwt.js";
import { sendCustomerCode } from "../utils/mailer.js";
import { generateOtp } from "../utils/otp.js";

const router = Router();
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function codeDigest(accessId, code) {
  return createHmac("sha256", process.env.JWT_SECRET || "dev-only-insecure-secret")
    .update("customer-code:" + accessId + ":" + code).digest("hex");
}

router.get("/access/:customerId", requireAuth, async (req, res, next) => {
  try {
    res.json(await CustomerAccess.get(req.user.id, req.params.customerId));
  } catch (error) {
    next(error);
  }
});

router.put("/access/:customerId", requireAuth, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: "Enter a valid customer email address" });
    const access = await CustomerAccess.save(req.user.id, req.params.customerId, email);
    if (!access) return res.status(404).json({ error: "Active customer not found" });
    res.json(access);
  } catch (error) {
    next(error);
  }
});

router.delete("/access/:customerId", requireAuth, async (req, res, next) => {
  try {
    await CustomerAccess.revoke(req.user.id, req.params.customerId);
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

router.post("/code", async (req, res, next) => {
  try {
    const { accessId } = req.body || {};
    const email = normalizeEmail(req.body?.email);
    if (typeof accessId !== "string" || !uuid.test(accessId) || !email) {
      return res.status(400).json({ error: "Open your workspace sign-in link and enter your email" });
    }

    const code = generateOtp();
    const digest = codeDigest(accessId, code);
    const access = await CustomerAccess.issue(accessId, email, digest);
    if (access) {
      try {
        await sendCustomerCode(access.email, code);
      } catch (error) {
        await CustomerAccess.cancelCode(accessId, digest);
        if (error.status !== 503) throw error;
      }
    }
    res.json({ message: "If the address matches this workspace link, a sign-in code was sent." });
  } catch (error) {
    next(error);
  }
});

router.post("/verify", async (req, res, next) => {
  try {
    const { accessId, code } = req.body || {};
    const email = normalizeEmail(req.body?.email);
    if (typeof accessId !== "string" || !uuid.test(accessId) || !email || typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: "Enter your email and six-digit code" });
    }
    const access = await CustomerAccess.verify(accessId, email, codeDigest(accessId, code));
    if (!access) return res.status(400).json({ error: "That code is invalid or expired. Request a new code and try again." });
    res.json({ access_token: signCustomerToken(access) });
  } catch (error) {
    next(error);
  }
});

router.get("/me", async (req, res, next) => {
  const token = req.headers.authorization?.split(" ");
  let session;
  try {
    if (token?.[0] === "Bearer") session = verifyCustomerToken(token[1]);
  } catch {
    return res.status(401).json({ error: "Your customer session has expired." });
  }
  if (!session?.sub || !uuid.test(session.sub)) {
    return res.status(401).json({ error: "Customer sign-in is required." });
  }

  try {
    const profile = await CustomerAccess.profile(session.sub, session.ver);
    if (!profile) return res.status(401).json({ error: "Customer access has changed. Sign in again." });
    const branches = await Branch.list(profile.ownerId, { limit: 10 });
    const branch = branches.find((item) => item.isDefault) || branches[0];
    res.json({ name: profile.name, email: profile.email, workspace: branch?.businessName || "FlowState" });
  } catch (error) {
    next(error);
  }
});

export default router;
