import Brand from "@/components/Brand";

/** @param {{ title: string, subtitle?: import('react').ReactNode, footer?: import('react').ReactNode, children?: import('react').ReactNode }} props */
export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <main className="auth-layout">
      <section className="auth-content flow-glass" aria-labelledby="auth-heading">
        <div className="auth-brand">
          <Brand to="/login" />
        </div>
        <h1 id="auth-heading">{title}</h1>
        {subtitle ? <p className="auth-subtitle">{subtitle}</p> : null}
        {children}
        {footer ? <div className="auth-footer">{footer}</div> : null}
      </section>
    </main>
  );
}
