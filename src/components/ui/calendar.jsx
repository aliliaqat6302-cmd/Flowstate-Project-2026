import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

/** @param {import('react').ComponentProps<typeof DayPicker>} props */
export function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("flow-calendar", className)}
      classNames={{
        caption: "flow-calendar-caption",
        caption_label: "flow-calendar-month",
        nav: "flow-calendar-nav",
        nav_button: "flow-calendar-arrow",
        table: "flow-calendar-grid",
        head_cell: "flow-calendar-weekday",
        cell: "flow-calendar-cell",
        day: "flow-calendar-day",
        day_selected: "flow-calendar-day-selected",
        day_today: "flow-calendar-today",
        day_outside: "flow-calendar-outside",
        day_disabled: "flow-calendar-disabled",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{ IconLeft: (iconProps) => <ChevronLeft {...iconProps} />, IconRight: (iconProps) => <ChevronRight {...iconProps} /> }}
      {...props}
    />
  );
}
