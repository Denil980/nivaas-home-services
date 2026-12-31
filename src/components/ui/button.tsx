"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "relative inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "font-body text-[0.9375rem] font-semibold leading-none",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:translate-y-0 active:scale-[0.985]",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-brand-700 text-white shadow-xs hover:-translate-y-0.5 hover:bg-brand-800 hover:shadow-sm active:bg-brand-900 disabled:bg-ink-300",
        secondary:
          "bg-white text-ink-900 border border-line-strong shadow-xs hover:-translate-y-0.5 hover:bg-canvas-2 hover:border-ink-300 hover:shadow-sm active:bg-canvas-3",
        subtle:
          "bg-brand-50 text-brand-800 hover:-translate-y-0.5 hover:bg-brand-100 active:bg-brand-200 border border-brand-100",
        ghost:
          "bg-transparent text-ink-700 hover:bg-canvas-2 active:bg-canvas-3",
        danger:
          "bg-danger-600 text-white shadow-xs hover:bg-danger-700 active:bg-danger-700",
        link:
          "bg-transparent text-brand-700 underline-offset-4 hover:underline px-0 h-auto",
        inverse:
          "bg-white text-brand-800 shadow-xs hover:bg-brand-50 active:bg-brand-100",
      },
      size: {
        sm: "h-9 rounded-[var(--radius-sm)] px-3 text-[0.8125rem] [&_svg]:size-4",
        md: "h-11 rounded-[var(--radius-md)] px-4 [&_svg]:size-[1.125rem]",
        lg: "h-12 rounded-[var(--radius-md)] px-6 text-base [&_svg]:size-5",
        icon: "h-10 w-10 rounded-[var(--radius-md)] [&_svg]:size-[1.125rem]",
        "icon-sm": "h-8 w-8 rounded-[var(--radius-sm)] [&_svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
  loadingLabel?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      loadingLabel,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            {loadingLabel ?? children}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
