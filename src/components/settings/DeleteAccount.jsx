import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { clearHeldOrders } from "@/lib/heldOrders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/lib/AuthContext";
import { Trash2, AlertTriangle } from "lucide-react";
import Panel from "@/components/ui-kit/Panel";

export default function DeleteAccount() {
  const { logout, user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [confirmText, setConfirmText] = useState("");

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const close = () => {
    if (deleting) return;
    setStep(0);
    setConfirmText("");
    setError("");
  };

  async function removeAccount() {
    if (deleting || confirmText !== "DELETE") return;
    setDeleting(true);
    setError("");
    try {
      await api.auth.deleteAccount(confirmText);
    } catch (err) {
      setError(err.message || "Could not delete your account.");
      setDeleting(false);
      return;
    }
    clearHeldOrders(user.id);
    queryClient.clear();
    logout(false);
    navigate("/login", { replace: true });
  }

  return (
    <Panel title="Delete Account" subtitle="Permanently remove your account and business records" className="border-destructive/30">
      <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
          <div className="text-sm text-foreground">
            <p className="font-medium">Warning: This action cannot be undone</p>
            <ul className="mt-2 space-y-1 text-muted-foreground list-disc pl-4">
              <li>All your business data will be permanently deleted</li>
              <li>Sales, purchases, inventory and customer records will be lost</li>
              <li>Cash transaction history will be erased</li>
              <li>You will be logged out immediately</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Button variant="destructive" onClick={() => setStep(1)} className="gap-2">
          <Trash2 className="h-4 w-4" />
          Delete My Account
        </Button>
      </div>

      <Dialog open={step > 0} onOpenChange={(open) => { if (!open) close(); }}>
        <DialogContent>
          {step === 1 && (
            <>
              <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                  This will permanently delete your account and all associated business data. This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={close}>Cancel</Button>
                <Button variant="destructive" onClick={() => setStep(2)}>Continue</Button>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <DialogHeader>
                <DialogTitle>Final confirmation</DialogTitle>
                <DialogDescription>
                  Type <span className="font-bold text-destructive">DELETE</span> below to permanently delete your account. You will be logged out immediately.
                </DialogDescription>
              </DialogHeader>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="mt-2"
              />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2 mt-4">
                <Button variant="outline" onClick={close} disabled={deleting}>Cancel</Button>
                <Button variant="destructive" disabled={confirmText !== "DELETE" || deleting} onClick={removeAccount}>
                  {deleting ? "Deleting…" : "Permanently Delete"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}