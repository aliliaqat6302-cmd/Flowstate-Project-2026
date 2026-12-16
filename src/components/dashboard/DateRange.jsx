import { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import DateInput from "@/components/ui-kit/DateInput";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const allDates = { from: "", to: "" };

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export function displayDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? (value || "—") : shortDate.format(date);
}

function rangeLabel({ from, to }) {
  if (from && to) return displayDate(from) + " – " + displayDate(to);
  if (from) return "From " + displayDate(from);
  if (to) return "Through " + displayDate(to);
  return "All dates";
}

export default function DateRange({ range, onChange }) {
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [draft, setDraft] = useState(range);

  function changePopover(next) {
    if (next) {
      setInvalid(false);
      setDraft(range);
    }
    setOpen(next);
  }

  function changeDate(key, value) {
    setInvalid(false);
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function apply(event) {
    event.preventDefault();
    const { from, to } = Object.fromEntries(new FormData(event.currentTarget));
    if (from && to && from > to) {
      setInvalid(true);
      return;
    }
    onChange({ from, to });
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={changePopover}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="overview-period" aria-label={"Date range: " + rangeLabel(range)}>
          <CalendarDays aria-hidden="true" /><span>{rangeLabel(range)}</span><ChevronDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} aria-label="Date range" className="w-[min(20rem,calc(100vw-2rem))]">
        <form className="flex flex-col gap-3" onSubmit={apply}>
          <h2 className="flow-display-title">Date range</h2>
          <div className="flex flex-col gap-1">
            <Label htmlFor="range-from">From</Label>
            <DateInput id="range-from" name="from" value={draft.from} onValueChange={(value) => changeDate("from", value)} calendarLabel="Open start date calendar" />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="range-to">To</Label>
            <DateInput id="range-to" name="to" value={draft.to} onValueChange={(value) => changeDate("to", value)} calendarLabel="Open end date calendar" />
          </div>
          {invalid ? <p role="alert" className="text-sm text-destructive">The end date must follow the start date.</p> : null}
          <div className="flex justify-between gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => { onChange(allDates); setOpen(false); }}>Clear dates</Button>
            <Button type="submit">Apply dates</Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
