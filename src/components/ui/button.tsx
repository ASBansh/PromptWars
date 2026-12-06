import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E42]/35 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-[#1B5E42] text-white hover:bg-[#154A34] shadow-[0_1px_2px_rgba(20,28,36,0.08)]",
        secondary:
          "bg-white text-[#141C24] border border-[#D2CBC0] hover:bg-[#F3EFE9]",
        subtle: "bg-[#F3EFE9] text-[#141C24] hover:bg-[#EAE4DB]",
        ghost: "text-[#4A5562] hover:bg-[#F3EFE9] hover:text-[#141C24]",
        danger: "bg-[#B42318] text-white hover:bg-[#911C13]",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
