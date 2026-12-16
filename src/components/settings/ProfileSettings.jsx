import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Panel from "@/components/ui-kit/Panel";

export default function ProfileSettings() {
  const { user, updateProfile } = useAuth();
  const storedName = user?.full_name || "";
  const [name, setName] = useState(storedName);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const changed = name.trim() !== storedName;

  async function submit(event) {
    event.preventDefault();
    if (saving || !changed) return;
    setSaving(true);
    setStatus(null);
    try {
      const profile = await updateProfile(name);
      setName(profile.full_name);
      setStatus({ message: "Profile saved." });
    } catch (error) {
      setStatus({ message: error.message || "Could not save your profile.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Profile">
      <form onSubmit={submit} className="grid max-w-xl gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-name">Display name</Label>
          <Input id="profile-name" autoComplete="name" maxLength={80} value={name} onChange={(event) => { setName(event.target.value); setStatus(null); }} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-email">Sign-in email</Label>
          <Input id="profile-email" type="email" value={user?.email || ""} readOnly />
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={!changed || saving}>{saving ? "Saving…" : "Save profile"}</Button>
          <Button type="button" variant="outline" disabled={!changed || saving} onClick={() => { setName(storedName); setStatus(null); }}>Discard changes</Button>
        </div>
        {status && <p role={status.error ? "alert" : "status"} className={status.error ? "text-sm text-destructive sm:col-span-2" : "text-sm text-positive sm:col-span-2"}>{status.message}</p>}
      </form>
    </Panel>
  );
}
