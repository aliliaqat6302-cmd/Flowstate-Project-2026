import { LogOut } from "lucide-react";
import { api } from "@/api/client";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function SidebarFooter({ collapsed }) {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const u = await api.auth.me();
        setUser(u);
      } catch {
        /* not logged in yet */
      }
    })();
  }, []);

  const handleLogout = async () => {
    await api.auth.logout();
    navigate("/login");
  };

  if (collapsed) {
    return (
      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Logout"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {user?.full_name?.[0]?.toUpperCase() || "U"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-foreground">
            {user?.full_name || "User"}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {user?.email || ""}
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Logout"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}