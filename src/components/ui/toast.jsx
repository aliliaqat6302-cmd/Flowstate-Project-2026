import React, { forwardRef } from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const ToastProvider = ToastPrimitive.Provider;

const ToastViewport = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Viewport>>} ref */
  ({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn("pointer-events-none fixed inset-x-0 bottom-[4.25rem] z-[100] flex max-h-screen flex-col-reverse gap-2 p-3 outline-none sm:inset-x-auto sm:bottom-0 sm:right-0 sm:w-[390px]", className)}
    {...props}
  />
));
ToastViewport.displayName = "ToastViewport";

const toastVariants = cva(
  "pointer-events-none group relative flex w-full items-start justify-between gap-3 rounded-md border p-4 pr-9 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-80 data-[state=open]:slide-in-from-bottom-2 data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)]",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive: "border-destructive bg-card text-destructive",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

const Toast = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & import("class-variance-authority").VariantProps<typeof toastVariants>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Root>>} ref */
  ({ className, variant, ...props }, ref) => (
  <ToastPrimitive.Root ref={ref} className={cn(toastVariants({ variant }), className)} {...props} />
));
Toast.displayName = "Toast";

const ToastAction = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Action>>} ref */
  ({ className, ...props }, ref) => (
  <ToastPrimitive.Action ref={ref} className={cn("pointer-events-auto inline-flex h-8 shrink-0 items-center rounded border px-2 text-sm font-semibold hover:bg-muted", className)} {...props} />
));
ToastAction.displayName = "ToastAction";

const ToastClose = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Close>>} ref */
  ({ className, ...props }, ref) => (
  <ToastPrimitive.Close ref={ref} className={cn("pointer-events-auto absolute right-2 top-2 rounded p-1.5 opacity-75 hover:bg-muted hover:opacity-100", className)} aria-label="Dismiss notification" {...props}>
    <X className="size-4" aria-hidden="true" />
  </ToastPrimitive.Close>
));
ToastClose.displayName = "ToastClose";

const ToastTitle = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Title>>} ref */
  ({ className, ...props }, ref) => (
  <ToastPrimitive.Title ref={ref} className={cn("text-sm font-semibold", className)} {...props} />
));
ToastTitle.displayName = "ToastTitle";

const ToastDescription = forwardRef(
  /** @param {React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>} props @param {React.ForwardedRef<React.ElementRef<typeof ToastPrimitive.Description>>} ref */
  ({ className, ...props }, ref) => (
  <ToastPrimitive.Description ref={ref} className={cn("text-sm", className)} {...props} />
));
ToastDescription.displayName = "ToastDescription";

export { ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose, ToastAction };
