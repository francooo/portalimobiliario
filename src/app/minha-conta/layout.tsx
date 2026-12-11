import { AppShell } from "@/components/app/app-shell";
import { SidebarTip } from "@/components/app/app-sidebar";

export default function AccountLayout({ children }: LayoutProps<"/minha-conta">) {
  return (
    <AppShell
      variant="account"
      searchPlaceholder="Buscar por bairro, cidade ou código"
      sidebarFooter={<SidebarTip title="Encontre sem recomeçar">Salve seus filtros e receba imóveis novos que combinam com você.</SidebarTip>}
    >
      {children}
    </AppShell>
  );
}
