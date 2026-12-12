import { Card, PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Relatórios" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Relatórios" />
      <Card className="max-w-2xl p-6">
        <p className="text-sm font-semibold text-amber-dark">Em breve</p>
        <p className="mt-2 text-sm text-muted">Relatórios de audiência, funil de contatos e desempenho por região entram numa próxima fase. Hoje, os números principais estão no Painel.</p>
      </Card>
    </>
  );
}
