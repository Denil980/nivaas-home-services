import * as React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 px-4 py-8" : "gap-3 px-6 py-14",
        className,
      )}
    >
      {icon ? (
        <div
          className={cn(
            "flex items-center justify-center rounded-full bg-canvas-2 text-ink-400",
            compact ? "size-10" : "size-12",
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <div className="max-w-md space-y-1.5">
        <h3
          className={cn(
            "font-heading font-semibold text-ink-900",
            compact ? "text-[0.9375rem]" : "text-[1.0625rem]",
          )}
        >
          {title}
        </h3>
        {description ? (
          <p className="text-[0.875rem] leading-relaxed text-ink-500">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
