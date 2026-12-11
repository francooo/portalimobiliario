import { ActionForm } from "@/components/broker/action-form";
import { Card, PageHeader } from "@/components/ui/misc";
import { RegionPicker } from "@/components/region-picker";
import { requireBroker } from "@/lib/session";
import { getBrokerRegionIds } from "@/server/broker";
import { saveRegionsAction } from "@/server/broker-actions";
import { getRegionOptions } from "@/server/regions";

export const metadata = { title: "Regiões atendidas" };

export default async function Page() {
  const { broker } = await requireBroker();
  const [options, mine] = await Promise.all([getRegionOptions(), getBrokerRegionIds(broker.id)]);
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Regiões atendidas" }]}
        title="Regiões atendidas"
        subtitle="Onde você atua. Aparecem na sua vitrine e ajudam clientes da região a encontrar você."
      />
      <Card className="max-w-3xl p-6">
        <ActionForm action={saveRegionsAction} submitLabel="Salvar regiões">
          <RegionPicker options={options} defaultSelected={mine} />
          <p className="text-xs text-muted">Digite “Bairro, Cidade” para incluir um bairro que ainda não está na lista. Ao menos uma região é exigida para publicar.</p>
        </ActionForm>
      </Card>
    </>
  );
}
