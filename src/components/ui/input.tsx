"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  /** Optional leading adornment icon. */
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, icon, className: _ignored, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {icon ? (
          <span
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 [&_svg]:size-[1.125rem]"
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          aria-invalid={invalid || undefined}
          className={cn(
            "h-11 w-full rounded-[var(--radius-md)] border bg-white px-3.5 text-[0.9375rem] text-ink-900",
            "placeholder:text-ink-400 transition-[border-color,box-shadow] duration-150",
            "focus:outline-none focus:ring-2 focus:ring-brand-600/15 focus:border-brand-600",
            "disabled:cursor-not-allowed disabled:bg-canvas-2 disabled:text-ink-400",
            icon && "pl-10",
            invalid
              ? "border-danger-600 focus:border-danger-600 focus:ring-danger-600/15"
              : "border-line-strong",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "min-h-[96px] w-full resize-y rounded-[var(--radius-md)] border border-line-strong bg-white px-3.5 py-2.5",
          "text-[0.9375rem] leading-relaxed text-ink-900 placeholder:text-ink-400",
          "transition-[border-color,box-shadow] duration-150",
          "focus:outline-none focus:ring-2 focus:ring-brand-600/15 focus:border-brand-600",
          "disabled:cursor-not-allowed disabled:bg-canvas-2",
          invalid && "border-danger-600 focus:border-danger-600 focus:ring-danger-600/15",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  onValueChange?: (value: string) => void;
  menuClassName?: string;
}

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractSelectOptions(children: React.ReactNode): ParsedOption[] {
  const result: ParsedOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as {
      value?: string | number;
      disabled?: boolean;
      children?: React.ReactNode;
    };
    if (child.type === "option") {
      const text =
        typeof props.children === "string" || typeof props.children === "number"
          ? String(props.children)
          : React.Children.toArray(props.children)
              .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : ""))
              .join("");
      result.push({
        value: props.value !== undefined ? String(props.value) : text,
        label: text,
        disabled: Boolean(props.disabled),
      });
    } else if (props.children) {
      result.push(...extractSelectOptions(props.children));
    }
  });
  return result;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      className,
      menuClassName,
      invalid,
      children,
      value,
      defaultValue,
      onChange,
      onValueChange,
      disabled,
      name,
      id,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
    },
    ref,
  ) => {
    const options = React.useMemo(() => extractSelectOptions(children), [children]);
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = React.useState(() =>
      defaultValue !== undefined
        ? String(defaultValue)
        : options[0]?.value ?? "",
    );
    const currentValue = isControlled ? String(value) : internalValue;
    const [open, setOpen] = React.useState(false);
    const [highlighted, setHighlighted] = React.useState(-1);
    const containerRef = React.useRef<HTMLDivElement>(null);

    const selectedOption =
      options.find((opt) => opt.value === currentValue) ?? options[0];

    React.useEffect(() => {
      if (!open) return;
      const idx = options.findIndex((opt) => opt.value === currentValue);
      setHighlighted(idx >= 0 ? idx : 0);
      const onPointerDown = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setOpen(false);
        }
      };
      const onEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("mousedown", onPointerDown);
      document.addEventListener("keydown", onEscape);
      return () => {
        document.removeEventListener("mousedown", onPointerDown);
        document.removeEventListener("keydown", onEscape);
      };
    }, [open, currentValue, options]);

    const commitValue = (nextValue: string) => {
      if (!isControlled) setInternalValue(nextValue);
      setOpen(false);
      onValueChange?.(nextValue);
      if (onChange) {
        const synthetic = {
          target: { value: nextValue, name: name ?? "" },
          currentTarget: { value: nextValue, name: name ?? "" },
        } as unknown as React.ChangeEvent<HTMLSelectElement>;
        onChange(synthetic);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled || !options.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          setHighlighted((prev) => {
            let next = (prev + 1) % options.length;
            while (options[next]?.disabled && next !== prev) {
              next = (next + 1) % options.length;
            }
            return next;
          });
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) {
          setOpen(true);
        } else {
          setHighlighted((prev) => {
            let next = (prev - 1 + options.length) % options.length;
            while (options[next]?.disabled && next !== prev) {
              next = (next - 1 + options.length) % options.length;
            }
            return next;
          });
        }
      } else if ((e.key === "Enter" || e.key === " ") && open) {
        e.preventDefault();
        const opt = options[highlighted];
        if (opt && !opt.disabled) commitValue(opt.value);
      } else if (e.key === "Tab" && open) {
        setOpen(false);
      }
    };

    return (
      <div className="relative w-full" ref={containerRef}>
        {name ? <input type="hidden" name={name} value={currentValue} /> : null}
        <button
          ref={ref}
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          onClick={() => !disabled && setOpen((v) => !v)}
          onKeyDown={handleKeyDown}
          className={cn(
            "flex h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-line-strong bg-white",
            "pl-3.5 pr-3 text-left text-[0.9375rem] text-ink-900",
            "transition-[border-color,box-shadow,background-color] duration-150",
            "hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-600/15 focus:border-brand-600",
            "disabled:cursor-not-allowed disabled:bg-canvas-2 disabled:text-ink-400",
            open && "border-brand-600 ring-2 ring-brand-600/15",
            invalid && "border-danger-600 focus:border-danger-600 focus:ring-danger-600/15",
            className,
          )}
        >
          <span className="truncate">{selectedOption?.label ?? "Select..."}</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-ink-400 transition-transform duration-200",
              open && "rotate-180 text-brand-700",
            )}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <div
            role="listbox"
            className={cn(
              "absolute left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-[var(--radius-lg)] border border-line bg-white/95 p-1.5 shadow-[0_18px_40px_-12px_rgba(13,44,35,0.22)] backdrop-blur-xl",
              menuClassName,
            )}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === currentValue;
              const isActive = idx === highlighted;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => !opt.disabled && commitValue(opt.value)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-left text-[0.875rem] transition-colors duration-100",
                    opt.disabled
                      ? "cursor-not-allowed text-ink-300"
                      : isSelected
                        ? "bg-brand-50 font-semibold text-brand-800"
                        : isActive
                          ? "bg-brand-50/70 text-brand-900"
                          : "text-ink-700 hover:bg-brand-50/70 hover:text-brand-900",
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? (
                    <Check
                      className="size-4 shrink-0 text-brand-700"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  },
);
Select.displayName = "Select";

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1 text-[0.8125rem] font-semibold text-ink-700"
      >
        {label}
        {required ? (
          <span className="text-danger-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p className="text-[0.8125rem] font-medium text-danger-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[0.8125rem] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}
