import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** @param {Omit<import('react').ComponentPropsWithoutRef<'input'>, 'id'> & { id: string, label: string, hint?: string }} props */
export function AuthField({ id, label, hint, placeholder, type = "text", ...props }) {
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const Icon = password ? LockKeyhole : type === "email" ? Mail : null;
  return (
    <div className="auth-field">
      <Label htmlFor={id}>{label}</Label>
      <div className="auth-field-control">
        {Icon ? <span className="auth-field-icon" aria-hidden="true"><Icon /></span> : null}
        <Input
          id={id}
          name={id}
          type={password && visible ? "text" : type}
          className="auth-input"
          data-has-icon={Icon ? "" : undefined}
          data-has-toggle={password ? "" : undefined}
          placeholder={placeholder}
          aria-describedby={hint ? id + "-hint" : undefined}
          {...props}
        />
        {password ? (
          <button
            type="button"
            className="auth-visibility"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-controls={id}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        ) : null}
      </div>
      {hint ? <p id={id + "-hint"} className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function AuthError({ children }) {
  return children ? <p className="auth-error" role="alert">{children}</p> : null;
}

/** @param {{ children: import('react').ReactNode, busy?: boolean, disabled?: boolean }} props */
export function AuthSubmit({ children, busy, disabled }) {
  return (
    <Button type="submit" className="auth-submit" disabled={busy || disabled} aria-busy={busy}>
      {children}
      {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
    </Button>
  );
}
