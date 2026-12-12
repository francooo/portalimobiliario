import { Card, PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "Configurações" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Configurações" />
      <Card className="max-w-2xl p-6">
        <p className="text-sm font-semibold text-amber-dark">Em breve</p>
        <p className="mt-2 text-sm text-muted">Parâmetros do portal (qualidade mínima, limites de envio, textos de e-mail) ainda são fixos no código. Esta tela é para editá-los no futuro.</p>
      </Card>
    </>
  );
}
