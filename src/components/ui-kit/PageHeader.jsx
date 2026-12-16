/** @param {{ title: string, description?: string, action?: import('react').ReactNode }} props */
export default function PageHeader({ title, description, action }) {
  return (
    <header className="flow-page-header">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div className="flow-page-actions">{action}</div> : null}
    </header>
  );
}
