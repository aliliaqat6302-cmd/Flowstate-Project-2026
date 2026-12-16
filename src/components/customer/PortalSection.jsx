import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { AuthError } from "@/components/AuthForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AccessForm({ customer, initial, refresh }) {
  const [access, setAccess] = useState(initial);
  const [email, setEmail] = useState(initial?.email || customer.email || customer.customerEmail || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const link = access ? window.location.origin + "/customer-login?access=" + access.id : "";

  async function update(revoke) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (revoke) {
        await api.customerPortal.revoke(customer.id);
        setAccess(null);
        setMessage("Customer sign-in disabled.");
      } else {
        const next = await api.customerPortal.enable(customer.id, email);
        setAccess(next);
        setEmail(next.email);
        setMessage("Customer sign-in enabled.");
      }
      refresh();
    } catch (err) {
      setError(err.message || "Could not update customer sign-in.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Sign-in link copied.");
    } catch {
      setError("Select the sign-in link and copy it from the field.");
    }
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); update(false); }}>
      <div className="space-y-1.5">
        <Label htmlFor="portal-customer-email">Customer sign-in email</Label>
        <Input id="portal-customer-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </div>
      {link && (
        <div className="space-y-1.5">
          <Label htmlFor="portal-customer-link">Customer sign-in link</Label>
          <div className="flex items-center gap-2">
            <Input id="portal-customer-link" value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
            <Button type="button" variant="outline" onClick={copyLink}>Copy link</Button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || email.trim().toLowerCase() === access?.email}>{access ? "Update email" : "Enable sign-in"}</Button>
        {access && <Button type="button" variant="outline" disabled={busy} onClick={() => update(true)}>Disable sign-in</Button>}
      </div>
      <AuthError>{error}</AuthError>
      {message && <p role="status" className="text-sm text-positive">{message}</p>}
    </form>
  );
}

export default function PortalSection({ customer, onClose }) {
  const query = useQuery({ queryKey: ["customer-portal-access", customer.id], queryFn: () => api.customerPortal.access(customer.id) });
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customer sign-in</DialogTitle>
          <DialogDescription>Enable email verification for {customer.name} and share their sign-in link.</DialogDescription>
        </DialogHeader>
        {query.isPending ? <p role="status">Loading customer access…</p> : query.isError ? (
          <div className="space-y-3">
            <AuthError>Could not load customer access.</AuthError>
            <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
          </div>
        ) : <AccessForm customer={customer} initial={query.data} refresh={query.refetch} />}
      </DialogContent>
    </Dialog>
  );
}
