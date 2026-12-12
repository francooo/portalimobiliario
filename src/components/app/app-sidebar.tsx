"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  FileText,
  Flag,
  Heart,
  Home,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  Store,
  User,
  Users,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: LucideIcon; badgeKey?: string; exact?: boolean };

export const BROKER_NAV: NavItem[] = [
  { href: "/painel", label: "Visão geral", icon: Home, exact: true },
  { href: "/painel/anuncios", label: "Meus anúncios", icon: FileText, exact: true },
  { href: "/painel/anuncios/novo", label: "Novo anúncio", icon: PlusCircle },
  { href: "/painel/leads", label: "Leads", icon: Users, badgeKey: "leads" },
  { href: "/painel/agenda", label: "Agenda de visitas", icon: CalendarDays, badgeKey: "visits" },
  { href: "/painel/candidaturas", label: "Candidaturas", icon: KeyRound, badgeKey: "applications" },
  { href: "/painel/vitrine", label: "Vitrine", icon: Store },
  { href: "/painel/regioes", label: "Regiões atendidas", icon: MapPin },
  { href: "/painel/plano", label: "Plano e cobrança", icon: CreditCard },
  { href: "/painel/configuracoes", label: "Configurações", icon: Settings },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Painel", icon: LayoutDashboard, exact: true },
  { href: "/admin/anuncios", label: "Anúncios", icon: Building2, badgeKey: "pending" },
  { href: "/admin/corretores", label: "Corretores", icon: Users, badgeKey: "brokers" },
  { href: "/admin/destaques", label: "Destaques da semana", icon: Store },
  { href: "/admin/regioes", label: "Regiões", icon: MapPin },
  { href: "/admin/denuncias", label: "Denúncias", icon: Flag, badgeKey: "reports" },
  { href: "/admin/financeiro", label: "Financeiro", icon: CircleDollarSign },
  { href: "/admin/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export const ACCOUNT_NAV: NavItem[] = [
  { href: "/minha-conta", label: "Visão geral", icon: LayoutDashboard, exact: true },
  { href: "/minha-conta/buscas-salvas", label: "Buscas salvas", icon: Search },
  { href: "/minha-conta/favoritos", label: "Favoritos", icon: Heart },
  { href: "/minha-conta/visitas", label: "Minhas visitas", icon: CalendarDays },
  { href: "/minha-conta/locacao", label: "Minha locação", icon: KeyRound },
  { href: "/minha-conta/mensagens", label: "Mensagens", icon: MessageSquare, badgeKey: "messages" },
  { href: "/minha-conta/perfil", label: "Meu perfil", icon: User },
];

export const NAV_SETS = { broker: BROKER_NAV, admin: ADMIN_NAV, account: ACCOUNT_NAV } as const;

type SidebarProps = { variant: keyof typeof NAV_SETS; badges?: Record<string, number>; footer?: ReactNode };

/** Sidebar que marca o item ativo pela URL. Use dentro de <Suspense>. */
export function AppSidebar(props: SidebarProps) {
  return <SidebarView {...props} pathname={usePathname()} />;
}

/** Versão sem leitura de URL (fallback de <Suspense> no shell estático). */
export function SidebarView({ variant, badges = {}, footer, pathname = "" }: SidebarProps & { pathname?: string }) {
  const dark = variant === "admin";
  const items = NAV_SETS[variant];
  const label = variant === "broker" ? "Espaço do corretor" : variant === "account" ? "Minha conta" : null;

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r lg:flex",
        dark ? "border-black bg-ink text-white" : "border-line bg-white",
      )}
    >
      <div className="px-5 pt-6 pb-4">
        <Logo dark={dark} stacked href={variant === "admin" ? "/admin" : variant === "broker" ? "/painel" : "/"} />
        {dark && (
          <span className="mt-3 block w-fit rounded-md bg-amber px-2 py-0.5 text-xs font-bold text-ink">Admin</span>
        )}
      </div>
      {label && <p className="px-5 pt-2 pb-2 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">{label}</p>}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label={label ?? "Admin"}>
        {items.map((it) => {
          const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/");
          const badge = it.badgeKey ? badges[it.badgeKey] : undefined;
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors",
                dark
                  ? active
                    ? "bg-amber font-semibold text-ink"
                    : "text-white/85 hover:bg-white/10"
                  : active
                    ? "border-l-[3px] border-amber bg-cream font-semibold"
                    : "text-ink hover:bg-paper",
              )}
            >
              <Icon className="size-5" strokeWidth={1.6} />
              <span className="flex-1">{it.label}</span>
              {badge ? (
                <span className="grid min-w-6 place-items-center rounded-full bg-amber px-1.5 text-xs font-bold text-ink">
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      {footer && <div className="p-4">{footer}</div>}
    </aside>
  );
}

/** Navegação horizontal para telas menores que lg (a sidebar fica oculta). */
export function MobileNav(props: { variant: keyof typeof NAV_SETS; badges?: Record<string, number> }) {
  return <MobileNavView {...props} pathname={usePathname()} />;
}

export function MobileNavView({
  variant,
  badges = {},
  pathname = "",
}: {
  variant: keyof typeof NAV_SETS;
  badges?: Record<string, number>;
  pathname?: string;
}) {
  return (
    <nav aria-label="Menu" className="flex gap-2 overflow-x-auto border-b border-line bg-white px-4 py-2 lg:hidden">
      {NAV_SETS[variant].map((it) => {
        const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/");
        const badge = it.badgeKey ? badges[it.badgeKey] : undefined;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm",
              active ? "border-amber bg-cream font-semibold" : "border-line text-ink",
            )}
          >
            {it.label}
            {badge ? <span className="rounded-full bg-amber px-1.5 text-xs font-bold">{badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarTip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-cream p-4">
      <p className="text-sm font-bold">{title}</p>
      <p className="mt-1 text-xs text-muted">{children}</p>
    </div>
  );
}

