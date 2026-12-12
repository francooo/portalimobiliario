import { Suspense, cache } from "react";
import { AppShell } from "@/components/app/app-shell";
import { AppSidebar, MobileNav, MobileNavView, SidebarView } from "@/components/app/app-sidebar";
import { getSessionUser } from "@/lib/session";
import { getAdminBadges } from "@/server/admin";

const loadBadges = cache(async () => {
  const user = await getSessionUser();
  return user?.role === "admin" ? getAdminBadges() : {};
});

async function AdminSidebar() {
  return <AppSidebar variant="admin" badges={await loadBadges()} />;
}
async function AdminMobileNav() {
  return <MobileNav variant="admin" badges={await loadBadges()} />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell
      variant="admin"
      searchPlaceholder="Buscar por código, corretor ou bairro"
      sidebar={
        <Suspense fallback={<SidebarView variant="admin" />}>
          <AdminSidebar />
        </Suspense>
      }
      mobileNav={
        <Suspense fallback={<MobileNavView variant="admin" />}>
          <AdminMobileNav />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
