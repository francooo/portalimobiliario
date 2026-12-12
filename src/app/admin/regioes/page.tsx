import { Card, PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";
import { getRegionsAdmin } from "@/server/admin";

export const metadata = { title: "Regiões" };

export default async function Page() {
  await requireAdmin();
  const regions = await getRegionsAdmin();
  return (
    <>
      <PageHeader title="Regiões" subtitle="Bairros cadastrados. Corretores incluem novos bairros no cadastro; os sem coordenada não aparecem no mapa." />
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="px-4 py-3 font-semibold">Bairro</th>
              <th className="px-4 py-3 font-semibold">Cidade</th>
              <th className="px-4 py-3 text-right font-semibold">Anúncios publicados</th>
              <th className="px-4 py-3 text-right font-semibold">Corretores</th>
              <th className="px-4 py-3 font-semibold">Mapa</th>
            </tr>
          </thead>
          <tbody>
            {regions.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{r.neighborhood}</td>
                <td className="px-4 py-3">
                  {r.city} - {r.uf}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{r.published}</td>
                <td className="px-4 py-3 text-right tabular-nums">{r.brokers}</td>
                <td className={cn("px-4 py-3", r.lat == null && "font-semibold text-amber-dark")}>{r.lat == null ? "Sem coordenada" : "OK"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
