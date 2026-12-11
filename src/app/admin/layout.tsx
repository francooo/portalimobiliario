import { AppShell } from "@/components/app/app-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell variant="admin" searchPlaceholder="Buscar por código, corretor ou bairro">
      {children}
    </AppShell>
  );
}
