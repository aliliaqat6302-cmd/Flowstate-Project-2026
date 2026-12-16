import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthField, AuthSubmit } from "@/components/AuthForm";
import { authPagePath, safeReturnTo } from "@/lib/authReturnTo";

export default function Register() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const returnTo = safeReturnTo();
  const loginUrl = authPagePath("/login", returnTo);

  async function register(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = form.get("password");
    setError("");
    if (password !== form.get("confirm-password")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const registration = await api.auth.register({ email, password });
      navigate(authPagePath("/verify-email", returnTo), { replace: true, state: registration });
    } catch (err) {
      setError(err.message || "Registration failed.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Create your workspace and verify your email before signing in."
      footer={<>Already have an account? <Link to={loginUrl}>Sign in</Link></>}
    >
      <form onSubmit={register} className="auth-form">
        <AuthError>{error}</AuthError>
        <AuthField id="email" label="Email address" placeholder="you@example.com" type="email" autoComplete="email" required />
        <AuthField id="password" label="Password" placeholder="Create a password" type="password" autoComplete="new-password" minLength={6} hint="Use at least 6 characters." required />
        <AuthField id="confirm-password" label="Confirm password" placeholder="Re-enter your password" type="password" autoComplete="new-password" minLength={6} required />
        <AuthSubmit busy={busy}>{busy ? "Creating account…" : "Create account"}</AuthSubmit>
      </form>
    </AuthLayout>
  );
}
