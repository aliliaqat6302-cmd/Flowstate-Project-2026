import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { preloadWorkspaceRoute } from "@/lib/workspaceRoutes";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthField, AuthSubmit } from "@/components/AuthForm";
import { authPagePath, safeReturnTo } from "@/lib/authReturnTo";

export default function Login() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const { state } = useLocation();
  const returnTo = safeReturnTo();
  const registerUrl = authPagePath("/register", returnTo);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setLoading(true);
    try {
      const workspaceRoute = preloadWorkspaceRoute(returnTo);
      await login(form.get("email"), form.get("password"));
      if (workspaceRoute) navigate(returnTo, { replace: true });
      else window.location.assign(returnTo);
    } catch (err) {
      if (err.data?.code === "EMAIL_VERIFICATION_REQUIRED") {
        navigate(authPagePath("/verify-email", returnTo), { state: { email: err.data.email } });
        return;
      }
      setError(err.message || "Invalid email or password");
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your FlowState workspace."
      footer={<div className="flex flex-wrap justify-between gap-x-3 gap-y-2"><span>New to FlowState? <Link to={registerUrl}>Create an account</Link></span><Link to="/customer-login">Customer sign-in</Link></div>}
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <AuthError>{error}</AuthError>
        {state?.emailVerified && <p role="status" className="text-sm">Email verified. Sign in to continue.</p>}
        {state?.passwordReset && <p role="status" className="text-sm">Password updated. Sign in with your new password.</p>}
        <AuthField id="email" label="Email address" defaultValue={state?.email} placeholder="you@example.com" type="email" autoComplete="email" required />
        <AuthField id="password" label="Password" placeholder="Enter your password" type="password" autoComplete="current-password" required />
        <Link to="/forgot-password" className="auth-forgot">Forgot password?</Link>
        <AuthSubmit busy={loading}>{loading ? "Signing in…" : "Sign in"}</AuthSubmit>
      </form>
    </AuthLayout>
  );
}
