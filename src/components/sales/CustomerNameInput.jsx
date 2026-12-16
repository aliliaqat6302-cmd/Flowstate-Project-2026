import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const inputId = "sale-customerName";
const listId = "sale-customer-suggestions";

export default function CustomerNameInput({ value, onValueChange, customers }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const activeOptionRef = useRef(null);
  const query = value.trim().toLowerCase();
  const names = [...new Set(customers.map((customer) => customer.name).filter(Boolean))]
    .filter((name) => name.toLowerCase().includes(query));
  const expanded = open && names.length > 0;

  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function changeOpen(next) {
    setOpen(next);
    setActiveIndex(-1);
  }

  function choose(name) {
    onValueChange(name);
    changeOpen(false);
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && expanded && names[activeIndex] !== undefined) {
      event.preventDefault();
      choose(names[activeIndex]);
      return;
    }
    if (!names.length || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    setOpen(true);
    setActiveIndex((index) => (index < 0
      ? (direction === 1 ? 0 : names.length - 1)
      : (index + direction + names.length) % names.length));
  }

  return (
    <Popover open={expanded} onOpenChange={changeOpen}>
      <PopoverAnchor asChild>
        <Input
          ref={inputRef}
          id={inputId}
          className="h-10"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && names[activeIndex] !== undefined ? listId + "-" + activeIndex : undefined}
          autoComplete="off"
          value={value}
          placeholder="Walk-in"
          onFocus={() => changeOpen(true)}
          onBlur={() => changeOpen(false)}
          onClick={() => { if (!open) changeOpen(true); }}
          onChange={(event) => { onValueChange(event.target.value); changeOpen(true); }}
          onKeyDown={handleKey}
        />
      </PopoverAnchor>
      <PopoverContent
        id={listId}
        role="listbox"
        aria-label="Customer suggestions"
        align="start"
        className="max-h-[min(13rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] max-w-[var(--radix-popover-content-available-width)] overflow-y-auto p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => { if (event.target === inputRef.current) event.preventDefault(); }}
      >
        {names.map((name, index) => (
          <div
            key={name}
            id={listId + "-" + index}
            role="option"
            aria-selected={index === activeIndex}
            ref={index === activeIndex ? activeOptionRef : undefined}
            className={cn(
              "cursor-default rounded-[var(--radius-small)] px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground",
              index === activeIndex && "bg-accent text-accent-foreground"
            )}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(name)}
          >
            {name}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
