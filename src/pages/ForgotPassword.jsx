import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthField, AuthSubmit } from "@/components/AuthForm";

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function requestReset(event) {
    event.preventDefault();
    const { email } = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setLoading(true);
    try {
      await api.auth.resetPasswordRequest(email);
      setSent(true);
    } catch (err) {
      setError(err.message || "Could not request a reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={sent ? "Check for a reset link" : "Reset your password"}
      subtitle={sent ? "If the account has a verified email, check that inbox for a reset link." : "Email reset is available for accounts with a verified email."}
      footer={<Link to="/login">Back to sign in</Link>}
    >
      {sent ? null : (
        <form onSubmit={requestReset} className="auth-form">
          <AuthError>{error}</AuthError>
          <AuthField id="email" label="Email address" placeholder="you@example.com" type="email" autoComplete="email" required />
          <AuthSubmit busy={loading}>{loading ? "Requesting link…" : "Request reset link"}</AuthSubmit>
        </form>
      )}
    </AuthLayout>
  );
}
