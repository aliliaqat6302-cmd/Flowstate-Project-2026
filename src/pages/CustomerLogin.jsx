import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/api/client";
import AuthLayout from "@/components/AuthLayout";
import { AuthError, AuthField, AuthSubmit } from "@/components/AuthForm";
import { Button } from "@/components/ui/button";

export default function CustomerLogin() {
  const [params] = useSearchParams();
  const accessId = params.get("access") || "";
  return <CustomerSignIn key={accessId} accessId={accessId} />;
}

function CustomerSignIn({ accessId }) {
  const storageKey = "flowstate:customer-session:" + accessId;
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState(null);
  const [checking, setChecking] = useState(() => !!accessId && !!sessionStorage.getItem(storageKey));

  useEffect(() => {
    const session = accessId && sessionStorage.getItem(storageKey);
    if (!session) return;
    let active = true;
    api.customerPortal.me(session).then((details) => {
      if (active) setProfile(details);
    }).catch((err) => {
      if (!active) return;
      if (err.status === 401) sessionStorage.removeItem(storageKey);
      setError(err.message || "Could not load your customer session.");
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [accessId, storageKey]);

  async function sendCode() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api.customerPortal.sendCode(accessId, email);
      setNotice(result.message);
      setSent(true);
    } catch (err) {
      setError(err.message || "Could not request a sign-in code.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!sent) {
      await sendCode();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = new FormData(event.currentTarget);
      const session = await api.customerPortal.verify(accessId, email, String(data.get("customer-code") || ""));
      const details = await api.customerPortal.me(session.access_token);
      sessionStorage.setItem(storageKey, session.access_token);
      setProfile(details);
    } catch (err) {
      setError(err.message || "Customer sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  if (profile) {
    return (
      <AuthLayout title={profile.name} subtitle={profile.workspace} footer={
        <Button variant="outline" onClick={() => { sessionStorage.removeItem(storageKey); setProfile(null); setSent(false); setNotice(""); }}>Sign out</Button>
      }>
        <dl className="mt-5 space-y-1">
          <dt className="text-sm text-muted-foreground">Verified email</dt><dd className="break-all">{profile.email}</dd>
        </dl>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Customer sign-in" subtitle="Use the link from your business and verify your email." footer={<Link to="/login">Staff sign-in</Link>}>
      {checking ? <p role="status" className="mt-4">Checking session…</p> : !accessId ? (
        <p className="mt-4 text-sm text-muted-foreground">Open the customer sign-in link shared with you by the business.</p>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <AuthError>{error}</AuthError>
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          <AuthField id="customer-email" type="email" label="Email address" autoComplete="email" value={email} readOnly={sent} onChange={(event) => setEmail(event.target.value)} required />
          {sent && (
            <AuthField id="customer-code" label="Verification code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} key="code" required />
          )}
          <AuthSubmit busy={busy}>{sent ? "Verify and sign in" : "Send code"}</AuthSubmit>
          {sent && (
            <div className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="ghost" onClick={() => { setSent(false); setNotice(""); setError(""); }} disabled={busy}>Change email</Button>
              <Button type="button" variant="ghost" onClick={sendCode} disabled={busy}>Resend code</Button>
            </div>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
