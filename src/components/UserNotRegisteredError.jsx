import { Link } from "react-router-dom";
import AuthLayout from "@/components/AuthLayout";

export default function UserNotRegisteredError() {
  return (
    <AuthLayout
      title="Access restricted"
      subtitle="Contact your workspace administrator to request access."
      footer={<Link to="/login">Back to sign in</Link>}
    />
  );
}
