import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<"input">} props @param {React.ForwardedRef<HTMLInputElement>} ref */
  ({ className, type, ...props }, ref) => {
  return (
    (<input
      type={type}
      className={cn(
        "flow-field flex h-9 w-full rounded-md border px-3 py-1 text-base file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground md:text-sm",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Input.displayName = "Input"

export { Input }
