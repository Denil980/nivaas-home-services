import * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps =
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    invalid?: boolean;
  };

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "w-full rounded-[var(--radius-md)] border bg-white px-3.5 py-2.5",
          "text-[0.9375rem] leading-relaxed text-ink-900 placeholder:text-ink-400",
          "transition-colors duration-150",
          "focus:outline-none focus:ring-2 focus:ring-brand-500/20",
          invalid
            ? "border-danger-600 focus:border-danger-600 focus:ring-danger-600/15"
            : "border-line hover:border-line-strong focus:border-brand-600",
          "disabled:cursor-not-allowed disabled:bg-canvas-2 disabled:text-ink-400",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";
