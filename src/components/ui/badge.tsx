import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tracking-tight",
  {
    variants: {
      variant: {
        green: "bg-[var(--primary-soft)] text-[var(--primary-dark)]",
        gold: "bg-[var(--gold-soft)] text-[var(--gold-dark)]",
        gray: "bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]",
        orange: "bg-[#FDECE4] text-[#9E471C]",
        red: "bg-[#FBEAEA] text-[#9B2C2C]",
      },
    },
    defaultVariants: {
      variant: "green",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
