import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function SearchInput({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="relative min-w-0 max-w-sm flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9 pr-9 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="flow-icon-button absolute right-0.5 top-1/2 -translate-y-1/2"
          aria-label="Clear search"
        >
          <X aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
