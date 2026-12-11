import { AppShell } from "@/components/app/app-shell";
import { SidebarTip } from "@/components/app/app-sidebar";

export default function BrokerLayout({ children }: LayoutProps<"/painel">) {
  return (
    <AppShell
      variant="broker"
      sidebarFooter={<SidebarTip title="Plano Profissional">Mais visibilidade para seus imóveis.</SidebarTip>}
    >
      {children}
    </AppShell>
  );
}
