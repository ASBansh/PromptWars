import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium tracking-tight border",
  {
    variants: {
      variant: {
        neutral: "bg-[#F3EFE9] text-[#4A5562] border-[#E6E1D8]",
        accent: "bg-[#EAF3EE] text-[#1B5E42] border-[#C4DFD1]",
        warning: "bg-[#FEF6EB] text-[#9A5B13] border-[#F4DFC1]",
        danger: "bg-[#FEF3F2] text-[#B42318] border-[#F7D4D1]",
        outline: "bg-white text-[#4A5562] border-[#D2CBC0]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
