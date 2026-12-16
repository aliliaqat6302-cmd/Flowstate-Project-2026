import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api/client";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthField, AuthSubmit } from "@/components/AuthForm";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const resetToken = params.get("resetToken") || params.get("token");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function reset(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = form.get("password");
    setError("");
    if (newPassword !== form.get("confirm-password")) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await api.auth.resetPassword({ resetToken, newPassword });
      api.auth.setToken(null);
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (err) {
      setError(err.message || "Could not reset your password.");
      setLoading(false);
    }
  }

  if (!resetToken || !/^[a-f0-9]{64}$/.test(resetToken)) return (
    <AuthLayout
      title="Invalid reset link"
      subtitle="Request a new link to reset your password."
      footer={<Link to="/forgot-password">Request reset link</Link>}
    />
  );

  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 6 characters.">
      <form onSubmit={reset} className="auth-form">
        <AuthError>{error}</AuthError>
        <AuthField id="password" label="New password" placeholder="Enter a new password" type="password" autoComplete="new-password" minLength={6} required />
        <AuthField id="confirm-password" label="Confirm password" placeholder="Re-enter your new password" type="password" autoComplete="new-password" minLength={6} required />
        <AuthSubmit busy={loading}>{loading ? "Resetting…" : "Reset password"}</AuthSubmit>
      </form>
    </AuthLayout>
  );
}
