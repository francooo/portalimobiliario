import { Suspense, cache } from "react";
import { AppShell } from "@/components/app/app-shell";
import { AppSidebar, MobileNav, MobileNavView, SidebarTip, SidebarView } from "@/components/app/app-sidebar";
import { getSessionUser } from "@/lib/session";
import { getAccountBadges } from "@/server/account";

const tip = <SidebarTip title="Encontre sem recomeçar">Salve seus filtros e receba imóveis novos que combinam com você.</SidebarTip>;

const loadBadges = cache(async () => {
  const user = await getSessionUser();
  return user ? getAccountBadges(user) : {};
});

async function AccountSidebar() {
  return <AppSidebar variant="account" footer={tip} badges={await loadBadges()} />;
}

async function AccountMobileNav() {
  return <MobileNav variant="account" badges={await loadBadges()} />;
}

export default function AccountLayout({ children }: LayoutProps<"/minha-conta">) {
  return (
    <AppShell
      variant="account"
      searchPlaceholder="Buscar por bairro, cidade ou código"
      sidebar={
        <Suspense fallback={<SidebarView variant="account" footer={tip} />}>
          <AccountSidebar />
        </Suspense>
      }
      mobileNav={
        <Suspense fallback={<MobileNavView variant="account" />}>
          <AccountMobileNav />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
