import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const field =
  "h-11 w-full rounded-[var(--radius-btn)] border border-hairline bg-white px-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/30 disabled:bg-paper aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(field, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(field, "h-auto min-h-28 py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        field,
        "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%23262626%22 stroke-width=%222%22><path d=%22m4 6 4 4 4-4%22/></svg>')] bg-[right_0.75rem_center] bg-no-repeat pr-9",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-sm font-semibold text-ink", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  error?: string | string[];
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const msg = Array.isArray(error) ? error[0] : error;
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {msg ? (
        <p className="mt-1.5 text-xs font-medium text-danger">{msg}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Checkbox({ className, label, ...props }: ComponentProps<"input"> & { label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <input
        type="checkbox"
        className={cn("size-5 cursor-pointer rounded accent-amber", className)}
        {...props}
      />
      {label}
    </label>
  );
}

export function Radio({ className, label, ...props }: ComponentProps<"input"> & { label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-start gap-2.5 text-sm">
      <input type="radio" className={cn("mt-0.5 size-5 cursor-pointer accent-amber", className)} {...props} />
      <span>{label}</span>
    </label>
  );
}

/** Mensagem de erro/sucesso de formulário. */
export function FormMessage({ tone = "danger", children }: { tone?: "danger" | "success"; children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3.5 py-2.5 text-sm font-medium",
        tone === "danger" ? "bg-danger-bg text-danger" : "bg-success-bg text-success",
      )}
    >
      {children}
    </p>
  );
}
