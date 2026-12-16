import { Layers3 } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ to = "/", compact = false }) {
  return (
    <Link to={to} className="flow-brand" aria-label="FlowState">
      <Layers3 className="flow-mark" aria-hidden="true" />
      {compact ? null : <span>FlowState</span>}
    </Link>
  );
}
