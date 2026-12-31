import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] font-body font-semibold tracking-[-0.005em] transition-colors duration-150",
  {
    variants: {
      variant: {
        neutral: "bg-canvas-2 text-ink-600 border border-line",
        brand: "bg-brand-50 text-brand-700 border border-brand-100",
        success: "bg-success-50 text-success-700 border border-success-50",
        warning: "bg-warn-50 text-warn-600 border border-warn-50",
        danger: "bg-danger-50 text-danger-600 border border-danger-50",
        info: "bg-info-50 text-info-600 border border-info-50",
        outline: "bg-white text-ink-600 border border-line-strong",
        solid: "bg-brand-700 text-white border border-brand-700",
      },
      size: {
        sm: "px-1.5 py-0.5 text-[0.6875rem]",
        md: "px-2 py-1 text-[0.75rem]",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "md",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { badgeVariants };
