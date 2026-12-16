"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"

const Select = SelectPrimitive.Root

const SelectGroup = SelectPrimitive.Group

const SelectValue = SelectPrimitive.Value

const SelectTrigger = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.Trigger>>} ref */
  ({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flow-field flow-picker-trigger flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-[var(--radius-control)] border px-3 text-left text-base md:text-sm data-[placeholder]:text-muted-foreground [&>span]:truncate",
      className
    )}
    {...props}>
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="flow-picker-chevron size-4 shrink-0" aria-hidden="true" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.ScrollUpButton>>} ref */
  ({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.ScrollDownButton>>} ref */
  ({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}>
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName

const SelectContent = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.Content>>} ref */
  ({ className, children, position = "popper", sideOffset = 6, ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn(
        "relative z-50 flow-picker-surface min-w-[8rem] overflow-hidden border text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        position === "popper" &&
          "max-h-[min(20rem,var(--radix-select-content-available-height))] max-w-[var(--radix-select-content-available-width)]",
        className
      )}
      position={position}
      sideOffset={sideOffset}
      collisionPadding={10}
      {...props}>
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn("p-1", position === "popper" &&
          "w-full min-w-[min(var(--radix-select-trigger-width),var(--radix-select-content-available-width))]")}>
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.Label>>} ref */
  ({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1.5 text-sm font-semibold", className)}
    {...props} />
))
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.Item>>} ref */
  ({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-[var(--radius-small)] py-2 pl-2.5 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[state=checked]:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}>
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText className="truncate">{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>} props @param {React.ForwardedRef<React.ElementRef<typeof SelectPrimitive.Separator>>} ref */
  ({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props} />
))
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
