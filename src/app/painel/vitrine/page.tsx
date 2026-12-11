import { ExternalLink } from "lucide-react";
import { ActionForm } from "@/components/broker/action-form";
import { LogoField } from "@/components/broker/logo-field";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Card, PageHeader } from "@/components/ui/misc";
import { requireBroker } from "@/lib/session";
import { saveVitrineAction } from "@/server/broker-actions";

export const metadata = { title: "Vitrine" };

const CRECI = {
  pendente: { label: "Em validação", tone: "cream" },
  validado: { label: "Validado", tone: "success" },
  recusado: { label: "Recusado", tone: "danger" },
} as const;

export default async function Page() {
  const { broker } = await requireBroker();
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Vitrine" }]}
        title="Sua vitrine"
        subtitle="Perfil público mostrado aos clientes e em cada anúncio seu."
        actions={
          <ButtonLink href={`/corretores/${broker.slug}`} variant="outline" target="_blank">
            <ExternalLink className="size-4" /> Ver vitrine pública
          </ButtonLink>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <ActionForm action={saveVitrineAction} submitLabel="Salvar vitrine">
            <Field label="Logo">
              <LogoField current={broker.logoUrl} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome da vitrine" htmlFor="displayName">
                <Input id="displayName" name="displayName" required maxLength={80} defaultValue={broker.displayName} />
              </Field>
              <Field label="Imobiliária" htmlFor="agency">
                <Input id="agency" name="agency" maxLength={120} defaultValue={broker.agency ?? ""} />
              </Field>
              <Field label="WhatsApp" htmlFor="whatsapp" hint="Com DDD. Aparece como botão na vitrine.">
                <Input id="whatsapp" name="whatsapp" type="tel" maxLength={20} defaultValue={broker.whatsapp ?? ""} />
              </Field>
              <Field label="Anos de mercado" htmlFor="yearsInMarket">
                <Input id="yearsInMarket" name="yearsInMarket" type="number" min={0} max={80} defaultValue={broker.yearsInMarket ?? ""} />
              </Field>
            </div>
            <Field label="Apresentação" htmlFor="bio" hint="Até 1.200 caracteres.">
              <Textarea id="bio" name="bio" rows={5} maxLength={1200} defaultValue={broker.bio ?? ""} />
            </Field>
          </ActionForm>
        </Card>
        <Card className="h-fit space-y-3 p-6 text-sm">
          <h2 className="text-lg font-bold">Credenciamento</h2>
          <p className="flex items-center justify-between">
            <span className="text-muted">CRECI</span>
            <span className="font-semibold">
              {broker.creci}-{broker.creciUf}
            </span>
          </p>
          <p className="flex items-center justify-between">
            <span className="text-muted">Situação</span>
            <Badge tone={CRECI[broker.creciStatus].tone}>{CRECI[broker.creciStatus].label}</Badge>
          </p>
          <p className="text-xs text-muted">O CRECI é validado pela equipe AF. Para corrigi-lo, fale com o suporte.</p>
        </Card>
      </div>
    </>
  );
}
