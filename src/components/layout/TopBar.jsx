import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, Menu, Plus, Search, Settings, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const headerDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

export default function TopBar({ page, pages, workspace, onOpenMenu }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, logout } = useAuth();
  const { dismiss } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const name = user?.full_name || user?.email || "Account";
  const initials = name.split(/[^a-zA-Z0-9]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "FS";

  useEffect(() => {
    function onKey(event) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="flow-topbar">
      <button type="button" className="flow-icon-button flow-mobile-toggle" onClick={onOpenMenu} aria-label="Open navigation">
        <Menu aria-hidden="true" />
      </button>
      <div className="flow-topbar-context">
        <div className="flow-topbar-labels"><strong>{page || "Workspace"}</strong><span title={workspace}>{workspace}</span></div>
        {page === "Overview" && <p>A view of your business workspace.</p>}
      </div>
      <div className="flow-topbar-actions">
        <button type="button" className="flow-icon-button flow-find" onClick={() => setSearchOpen(true)} aria-label="Find a page" title="Find a page" aria-keyshortcuts="Control+k Meta+k">
          <Search aria-hidden="true" />
        </button>
        <span className="flow-topbar-date">{headerDate.format(new Date())}</span>
        {page !== "Point of sale" && (
          <Button asChild className="flow-pos-button"><Link to="/pos" aria-label="Open POS"><Plus aria-hidden="true" /><span>Open POS</span></Link></Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flow-account" aria-label="Account menu">
              <span>{initials}</span><ChevronDown aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuLabel className="max-w-64 truncate">{name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to="/settings#account"><UserRound className="mr-2 size-4" />Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings"><Settings className="mr-2 size-4" />Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => { dismiss(); logout(false); queryClient.clear(); navigate("/login", { replace: true }); }}>
                <LogOut className="mr-2 size-4" />Sign out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="w-[calc(100%-2rem)] overflow-hidden rounded-2xl p-0">
          <DialogTitle className="sr-only">Find a page</DialogTitle>
          <DialogDescription className="sr-only">Search workspace pages by name.</DialogDescription>
          <Command>
            <CommandInput placeholder="Find a page…" aria-label="Search workspace pages" className="h-12 pr-8" />
            <CommandList className="p-2">
              <CommandEmpty>No matching pages.</CommandEmpty>
              <CommandGroup heading="Pages">
                {pages.map(({ to, label, icon: Icon, keywords }) => (
                  <CommandItem key={to} value={label} keywords={keywords} onSelect={() => { navigate(to); setSearchOpen(false); }}>
                    <Icon aria-hidden="true" />{label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </header>
  );
}
