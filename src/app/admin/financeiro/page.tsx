import { Card, PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Financeiro" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Financeiro" />
      <Card className="max-w-2xl p-6">
        <p className="text-sm font-semibold text-amber-dark">Em breve</p>
        <p className="mt-2 text-sm text-muted">Cobrança de planos e destaques pagos ainda não foi definida. Quando houver regras e um meio de pagamento escolhido, os relatórios financeiros entram aqui.</p>
      </Card>
    </>
  );
}
