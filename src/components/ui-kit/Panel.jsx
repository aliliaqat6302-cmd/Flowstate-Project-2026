import { cn } from "@/lib/utils";

/** @param {{ title?: import('react').ReactNode, subtitle?: import('react').ReactNode, action?: import('react').ReactNode, children: import('react').ReactNode, className?: string }} props */
export default function Panel({ title, subtitle, action, children, className }) {
  return (
    <section className={cn("flow-panel", className)}>
      {title || subtitle || action ? (
        <header className="flow-panel-header">
          <div>
            {title ? <h2>{title}</h2> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}
