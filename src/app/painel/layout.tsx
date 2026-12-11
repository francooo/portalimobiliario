import { Suspense, cache } from "react";
import { eq } from "drizzle-orm";
import { AppShell } from "@/components/app/app-shell";
import { AppSidebar, MobileNav, MobileNavView, SidebarTip, SidebarView } from "@/components/app/app-sidebar";
import { db, schema as s } from "@/db";
import { getSessionUser } from "@/lib/session";
import { getBrokerBadges } from "@/server/broker";

const tip = <SidebarTip title="Responda rápido">Leads respondidos na primeira hora convertem mais visitas.</SidebarTip>;

/** Deduplicado por requisição: sidebar e menu do celular usam o mesmo resultado. */
const loadBadges = cache(async () => {
  const user = await getSessionUser();
  if (!user) return {};
  const [b] = await db.select({ id: s.brokers.id }).from(s.brokers).where(eq(s.brokers.userId, user.id)).limit(1);
  return b ? getBrokerBadges(b.id) : {};
});

async function BrokerSidebar() {
  return <AppSidebar variant="broker" footer={tip} badges={await loadBadges()} />;
}

async function BrokerMobileNav() {
  return <MobileNav variant="broker" badges={await loadBadges()} />;
}

export default function BrokerLayout({ children }: LayoutProps<"/painel">) {
  return (
    <AppShell
      variant="broker"
      sidebar={
        <Suspense fallback={<SidebarView variant="broker" footer={tip} />}>
          <BrokerSidebar />
        </Suspense>
      }
      mobileNav={
        <Suspense fallback={<MobileNavView variant="broker" />}>
          <BrokerMobileNav />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
