/* eslint-disable react-refresh/only-export-components */
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-label-sm whitespace-nowrap outline-none focus-visible:ring-[2px] focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50 transition-all duration-300 hover-lift [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary hover:bg-primary-fixed shadow-[0_4px_14px_rgba(173,198,255,0.25)] hover:shadow-[0_6px_20px_rgba(173,198,255,0.4)] border border-primary/20",
        premium: "bg-[#3B82F6]/30 backdrop-blur-lg border border-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),_0_10px_30px_rgba(0,0,0,0.5)] hover:bg-[#3B82F6]/40",
        glass: "bg-white/[0.05] backdrop-blur-xl border border-white/10 text-white shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:bg-white/[0.1] hover:border-white/20",
        destructive: "bg-error text-on-error hover:bg-error/90 shadow-[0_4px_14px_rgba(255,180,171,0.25)]",
        outline: "border border-white/10 bg-transparent text-on-surface hover:bg-white/5",
        secondary: "bg-secondary text-on-secondary hover:bg-secondary-fixed",
        ghost: "hover:bg-white/5 text-on-surface-variant hover:text-on-surface",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-6 py-2 has-[>svg]:px-4",
        xs: "h-6 gap-1 px-3 text-[11px] has-[>svg]:px-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-4 has-[>svg]:px-3",
        lg: "h-12 px-8 text-body-md has-[>svg]:px-5",
        icon: "size-10",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
