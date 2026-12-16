import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthSubmit } from "@/components/AuthForm";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { authPagePath, safeReturnTo } from "@/lib/authReturnTo";

export default function VerifyEmail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState(state?.verificationSent === false
    ? "Your account was created, but the email could not be sent. Try sending a new code."
    : "");
  const [notice, setNotice] = useState("");
  const email = state?.email;
  const loginUrl = authPagePath("/login", safeReturnTo());

  async function verify(event) {
    event.preventDefault();
    if (pending || code.length !== 6) return;
    setError("");
    setNotice("");
    setPending("verify");
    try {
      await api.auth.verifyOtp({ email, otpCode: code });
      navigate(loginUrl, { replace: true, state: { email, emailVerified: true } });
    } catch (err) {
      setError(err.message || "Could not verify the code. Please try again.");
    } finally {
      setPending("");
    }
  }

  async function resend() {
    if (pending) return;
    setError("");
    setNotice("");
    setPending("resend");
    try {
      const result = await api.auth.resendOtp(email);
      setNotice(result.message);
    } catch (err) {
      setError(err.message || "Could not send a new code. Please try again.");
    } finally {
      setPending("");
    }
  }

  if (!email) return <Navigate to={loginUrl} replace />;

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={<>Enter the six-digit code for <span className="break-all font-medium">{email}</span>.</>}
      footer={<Link to={loginUrl} state={{ email }}>Back to sign in</Link>}
    >
      <form onSubmit={verify} className="auth-form">
        <AuthError>{error}</AuthError>
        {notice && <p role="status" className="text-sm">{notice}</p>}
        <InputOTP
          aria-label="Verification code"
          autoComplete="one-time-code"
          maxLength={6}
          pattern="[0-9]*"
          value={code}
          onChange={setCode}
          containerClassName="w-full"
          disabled={pending !== ""}
        >
          <InputOTPGroup className="auth-otp">
            {[0, 1, 2, 3, 4, 5].map((index) => <InputOTPSlot key={index} index={index} />)}
          </InputOTPGroup>
        </InputOTP>
        <AuthSubmit busy={pending === "verify"} disabled={pending !== "" || code.length !== 6}>
          {pending === "verify" ? "Verifying…" : "Verify email"}
        </AuthSubmit>
        <button type="button" className="auth-forgot" disabled={pending !== ""} onClick={resend}>
          {pending === "resend" ? "Sending code…" : "Send a new code"}
        </button>
      </form>
    </AuthLayout>
  );
}
