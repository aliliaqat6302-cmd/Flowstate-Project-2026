import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Radix reserves the empty string for an unselected placeholder.
const emptyOption = "__flowstate_empty_option__";

/** @param {{value: string, children: import("react").ReactNode}} props */
export function GlassSelectOption({ value, children }) {
  return <SelectItem value={value || emptyOption}>{children}</SelectItem>;
}

/** @param {Omit<import("react").ComponentPropsWithoutRef<"button">, "value" | "onChange"> & {value: string, onValueChange: (value: string) => void, placeholder?: string, required?: boolean}} props */
export default function GlassSelect({ value, onValueChange, placeholder, required = false, disabled, children, ...triggerProps }) {
  return (
    <Select
      value={value || (required ? "" : emptyOption)}
      onValueChange={(next) => onValueChange(next === emptyOption ? "" : next)}
      required={required}
      disabled={disabled}
    >
      <SelectTrigger {...triggerProps}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent align="start">
        <SelectGroup>{children}</SelectGroup>
      </SelectContent>
    </Select>
  );
}
