import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronRight as Sep, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn, initials } from "@/lib/utils";

/* ---------- Logo ---------- */
export function Logo({ dark = false, stacked = false, href = "/" }: { dark?: boolean; stacked?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="AF Soluções Imobiliárias — início">
      <span
        className={cn(
          "grid size-9 place-items-center rounded-lg text-[15px] font-extrabold tracking-tight",
          dark ? "bg-white text-ink" : "bg-ink text-white",
        )}
      >
        AF
      </span>
      <span className={cn("font-bold leading-tight tracking-tight", dark ? "text-white" : "text-ink", stacked ? "text-[15px]" : "text-[15px]")}>
        {stacked ? (
          <>
            AF Soluções
            <br />
            Imobiliárias
          </>
        ) : (
          "AF Soluções Imobiliárias"
        )}
      </span>
    </Link>
  );
}

/* ---------- Card ---------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card", className)}>{children}</div>;
}

export function CardHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <h2 className="text-lg font-bold">{title}</h2>
      {action}
    </div>
  );
}

/* ---------- KPI ---------- */
export function Kpi({
  label,
  value,
  delta,
  hint,
  icon: Icon,
  hintTone = "muted",
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  hint?: string;
  icon?: LucideIcon;
  hintTone?: "muted" | "success" | "amber";
}) {
  return (
    <div className="card flex items-center gap-4 p-5">
      {Icon && (
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-cream text-amber-dark">
          <Icon className="size-6" strokeWidth={1.5} />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 flex items-baseline gap-2 text-2xl font-bold">
          {value}
          {delta && <span className="text-sm font-semibold text-success">▲ {delta}</span>}
          {hint && (
            <span
              className={cn(
                "text-xs font-semibold",
                hintTone === "success" && "text-success",
                hintTone === "amber" && "text-amber-dark",
                hintTone === "muted" && "text-muted",
              )}
            >
              {hint}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/* ---------- Avatar ---------- */
export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full bg-cream font-semibold text-amber-dark", className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}

/* ---------- Breadcrumb ---------- */
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Trilha" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <Sep className="size-3.5" aria-hidden />}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink">
              {it.label}
            </Link>
          ) : (
            <span className="text-ink">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* ---------- Page header (back office) ---------- */
export function PageHeader({
  title,
  subtitle,
  actions,
  breadcrumb,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: { label: string; href?: string }[];
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {breadcrumb && <Breadcrumb items={breadcrumb} />}
        <h1 className="mt-1 text-[1.75rem] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

/* ---------- Pagination ---------- */
export function Pagination({ page, totalPages, hrefFor }: { page: number; totalPages: number; hrefFor: (p: number) => string }) {
  if (totalPages <= 1) return null;
  const pages: (number | "…")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const base = "grid size-9 place-items-center rounded-lg border border-line bg-white text-sm font-semibold";
  return (
    <nav aria-label="Paginação" className="flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={base} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "opacity-40")}>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(base, p === page && "border-amber bg-amber")}
          >
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={base} aria-label="Próxima página">
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(base, "opacity-40")}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon: Icon, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-hairline bg-white px-6 py-14 text-center">
      {Icon && (
        <span className="grid size-14 place-items-center rounded-full bg-cream text-amber-dark">
          <Icon className="size-7" strokeWidth={1.5} />
        </span>
      )}
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}

/* ---------- Progress ---------- */
export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-line", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-amber transition-[width]" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

/* ---------- Stepper ---------- */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-3">
      {steps.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={s} className="flex items-center gap-3">
            {i > 0 && <span className={cn("hidden h-px w-14 sm:block lg:w-24", done || active ? "bg-amber" : "bg-line")} />}
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full text-sm font-bold",
                done || active ? "bg-amber text-ink" : "bg-neutral-bg text-muted",
              )}
            >
              {done ? "✓" : n}
            </span>
            <span className={cn("text-sm", active ? "font-semibold text-ink" : done ? "text-ink" : "text-muted")}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
