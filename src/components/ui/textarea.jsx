import * as React from "react"

import { cn } from "@/lib/utils"

const Textarea = React.forwardRef(
  /** @param {React.ComponentPropsWithoutRef<"textarea">} props @param {React.ForwardedRef<HTMLTextAreaElement>} ref */
  ({ className, ...props }, ref) => {
  return (
    (<textarea
      className={cn(
        "flow-field flex min-h-[60px] w-full rounded-md border px-3 py-2 text-base md:text-sm",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Textarea.displayName = "Textarea"

export { Textarea }
