import { Link } from "react-router-dom";
import AuthLayout from "@/components/AuthLayout";

export default function PageNotFound() {
  return (
    <AuthLayout
      title="Page not found"
      subtitle="The address you opened doesn’t match a page in FlowState."
      footer={<Link to="/">Go to workspace</Link>}
    />
  );
}
