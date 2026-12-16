/** @param {{ title: string, description?: string, action?: import('react').ReactNode }} props */
export default function EmptyState({ title, description, action }) {
  return (
    <div className="flow-empty">
      <p>{title}</p>
      {description ? <div>{description}</div> : null}
      {action}
    </div>
  );
}
