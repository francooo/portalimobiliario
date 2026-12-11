import { Bell, LogOut, Search } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { AppSidebar, MobileNav, MobileNavView, NAV_SETS, SidebarView } from "@/components/app/app-sidebar";
import { Avatar } from "@/components/ui/misc";
import { getSessionUser } from "@/lib/session";
import { logoutAction } from "@/server/auth-actions";

const ROLE_LABEL = { corretor: "Corretor", admin: "Administrador", interessado: "Cliente" } as const;

async function UserMenu() {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-4">
      <button type="button" aria-label="Notificações" className="relative grid size-10 place-items-center rounded-full hover:bg-paper">
        <Bell className="size-5" strokeWidth={1.6} />
      </button>
      <div className="flex items-center gap-3">
        <Avatar name={user.name ?? "Usuário"} src={user.image} size={40} />
        <div className="hidden leading-tight sm:block">
          <p className="text-sm font-semibold">{user.name}</p>
          <p className="text-xs text-muted">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>
      <form action={logoutAction}>
        <button type="submit" aria-label="Sair" title="Sair" className="grid size-10 place-items-center rounded-full text-muted hover:bg-paper hover:text-ink">
          <LogOut className="size-5" strokeWidth={1.6} />
        </button>
      </form>
    </div>
  );
}

/**
 * Estrutura do back office (corretor/admin) e da área do cliente:
 * sidebar fixa + barra superior com busca e usuário.
 */
export function AppShell({
  variant,
  children,
  sidebarFooter,
  sidebar,
  mobileNav,
  searchPlaceholder = "Buscar imóveis, leads ou mensagens…",
}: {
  variant: keyof typeof NAV_SETS;
  children: ReactNode;
  sidebarFooter?: ReactNode;
  /** Substitui a sidebar padrão (ex.: versão com contadores carregados do banco). */
  sidebar?: ReactNode;
  /** Substitui o menu horizontal do celular (ex.: com contadores). */
  mobileNav?: ReactNode;
  searchPlaceholder?: string;
}) {
  return (
    <div className="flex min-h-screen bg-paper">
      {sidebar ?? (
        <Suspense fallback={<SidebarView variant={variant} footer={sidebarFooter} />}>
          <AppSidebar variant={variant} footer={sidebarFooter} />
        </Suspense>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-6 border-b border-line bg-white/95 px-6 backdrop-blur lg:px-8">
          <form className="relative max-w-md flex-1" action={variant === "admin" ? "/admin/anuncios" : variant === "broker" ? "/painel/anuncios" : "/busca"}>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
            <input name="q" placeholder={searchPlaceholder} aria-label="Buscar" className="h-11 w-full rounded-lg border border-hairline bg-white pr-3 pl-10 text-sm focus:border-amber focus:outline-none" />
          </form>
          <div className="ml-auto">
            <Suspense fallback={<div className="h-10 w-48 animate-pulse rounded-full bg-paper" />}>
              <UserMenu />
            </Suspense>
          </div>
        </header>
        {mobileNav ?? (
          <Suspense fallback={<MobileNavView variant={variant} />}>
            <MobileNav variant={variant} />
          </Suspense>
        )}
        <main className="flex-1 px-6 py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
