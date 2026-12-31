import { cn } from "@/lib/utils";

/**
 * Nivaas brand mark.
 *
 * A stylised roofline over a doorway aperture: a home, viewed straight on.
 * Drawn on a 24x24 grid with a consistent 1.6px stroke so it sits correctly
 * beside Manrope wordmark text at every size.
 */
export function BrandMark({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn("size-7", className)}
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M3.5 10.4 12 3.6l8.5 6.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.4 10.9v8.1a1 1 0 0 0 1 1h11.2a1 1 0 0 0 1-1v-8.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.9 20v-4.7a2.1 2.1 0 0 1 4.2 0V20"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({
  className,
  compact = false,
  inverted = false,
}: {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]",
          inverted ? "bg-white/12 text-white" : "bg-brand-700 text-white",
        )}
      >
        <BrandMark className="size-[1.375rem]" />
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-heading text-[1.0625rem] font-extrabold tracking-[-0.03em]",
              inverted ? "text-white" : "text-ink-900",
            )}
          >
            Nivaas
          </span>
          <span
            className={cn(
              "mt-0.5 text-[0.625rem] font-medium tracking-[0.08em]",
              inverted ? "text-brand-200" : "text-ink-400",
            )}
          >
            HOME SERVICES
          </span>
        </span>
      ) : null}
    </span>
  );
}
