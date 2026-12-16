import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Printer, ChevronDown } from "lucide-react";

const OPTIONS = [
  { group: "Quick Print", items: [
    { key: "receipt", label: "Print Receipt" },
    { key: "thermal", label: "Print Thermal Receipt" },
  ]},
  { group: "Invoice", items: [
    { key: "invoice", label: "Print Invoice" },
    { key: "a4", label: "Print A4 Invoice" },
  ]},
  { group: "Copies", items: [
    { key: "customer-copy", label: "Print Customer Copy" },
    { key: "duplicate", label: "Print Duplicate" },
  ]},
  { group: "Reprint", items: [
    { key: "reprint-last", label: "Reprint Last Receipt" },
    { key: "reprint-previous", label: "Reprint Previous Receipt" },
  ]},
];

/** @param {{ onSelect: (key: string) => void, disabled?: boolean }} props */
export default function PrintDropdown({ onSelect, disabled }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={disabled} className="rounded-full bg-primary px-6 hover:bg-primary/90">
          <Printer className="h-4 w-4" /> Print <ChevronDown className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {OPTIONS.map((group, gi) => (
          <div key={gi}>
            <DropdownMenuLabel>{group.group}</DropdownMenuLabel>
            {group.items.map((item) => (
              <DropdownMenuItem key={item.key} onClick={() => onSelect(item.key)}>
                {item.label}
              </DropdownMenuItem>
            ))}
            {gi < OPTIONS.length - 1 && <DropdownMenuSeparator />}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}