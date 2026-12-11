import { Card, PageHeader } from "@/components/ui/misc";
import { requireBroker } from "@/lib/session";

export const metadata = { title: "Plano e cobrança" };

export default async function Page() {
  const { broker } = await requireBroker();
  return (
    <>
      <PageHeader breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Plano e cobrança" }]} title="Plano e cobrança" />
      <Card className="max-w-2xl space-y-3 p-6">
        <p className="text-sm text-muted">Plano atual</p>
        <p className="text-2xl font-bold capitalize">{broker.plan}</p>
        <p className="text-sm text-muted">
          Planos pagos e cobrança ainda não estão disponíveis. Enquanto isso, o destaque na vitrine é concedido pela curadoria da equipe AF.
        </p>
      </Card>
    </>
  );
}
