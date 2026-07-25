import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md px-4 py-2 font-body-md shadow-inner transition-all duration-300 outline-none placeholder:text-on-surface-variant/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 text-white",
        "focus-visible:border-primary/50 focus-visible:ring-[2px] focus-visible:ring-primary/30 focus-visible:bg-white/10",
        "aria-invalid:border-error aria-invalid:ring-error/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }
