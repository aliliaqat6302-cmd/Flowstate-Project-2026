import { lazy, Suspense, useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const Calendar = lazy(() => import("@/components/ui/calendar").then(({ Calendar }) => ({ default: Calendar })));

function readDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "") || value.startsWith("0000")) return undefined;
  const date = new Date(value + "T00:00:00");
  return !Number.isNaN(date.getTime()) && dateValue(date) === value ? date : undefined;
}

function dateValue(date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return [year, month, day].join("-");
}

/** @param {Omit<import('react').ComponentPropsWithoutRef<'input'>, 'type' | 'value' | 'onChange' | 'min' | 'max'> & { value: string, onValueChange: (value: string) => void, calendarLabel?: string, min?: string, max?: string }} props */
export default function DateInput({
  value,
  onValueChange,
  calendarLabel = "Open calendar",
  className,
  min,
  max,
  disabled,
  ...props
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const text = draft?.previous === value ? draft.text : (value || "");
  const earliest = readDate(min);
  const latest = readDate(max);
  const current = readDate(value);
  const selected = current && (!earliest || current >= earliest) && (!latest || current <= latest)
    ? current
    : undefined;
  const today = new Date();
  const initialMonth = selected ?? (earliest && today < earliest ? earliest : latest && today > latest ? latest : today);
  const unavailable = [
    ...(earliest ? [{ before: earliest }] : []),
    ...(latest ? [{ after: latest }] : []),
  ];

  const parsed = readDate(text);
  let validationMessage = "";
  if (text && !parsed) validationMessage = "Enter a real date in YYYY-MM-DD format.";
  if (parsed && earliest && parsed < earliest) validationMessage = "Choose a date on or after " + min + ".";
  if (parsed && latest && parsed > latest) validationMessage = "Choose a date on or before " + max + ".";

  function edit(next) {
    if (next && !readDate(next)) {
      setDraft({ previous: value, text: next });
      return;
    }
    setDraft(null);
    onValueChange(next);
  }

  function pick(next) {
    edit(next);
    setOpen(false);
  }

  return (
    <div className="flow-date-field">
      <Input
        type="text"
        value={text}
        placeholder="YYYY-MM-DD"
        autoComplete="off"
        onChange={(event) => edit(event.target.value)}
        disabled={disabled}
        className={cn("flow-date-entry", className)}
        {...props}
        ref={(input) => { input?.setCustomValidity(validationMessage); }}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="flow-date-trigger" aria-label={calendarLabel} disabled={disabled}>
            <CalendarDays aria-hidden="true" />
            <ChevronDown aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="flow-calendar-popover w-auto p-2" align="end" aria-label={calendarLabel}>
          <Suspense fallback={<Skeleton role="status" aria-label="Loading calendar" className="flow-calendar h-64" />}>
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={initialMonth}
              onSelect={(date) => { if (date) pick(dateValue(date)); }}
              fromDate={earliest}
              toDate={latest}
              disabled={unavailable}
              initialFocus
            />
          </Suspense>
          {!props.required && text ? (
            <div className="flex justify-end border-t px-1 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => pick("")}>
                Clear date
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  );
}
