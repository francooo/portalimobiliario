import { asc } from "drizzle-orm";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { Card, CardHeader, PageHeader } from "@/components/ui/misc";
import { db, schema as s } from "@/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { saveCostRuleAction } from "@/server/tools-actions";

export const metadata = { title: "Configurações" };

type Rule = typeof s.costRules.$inferSelect;

function RuleForm({ r }: { r?: Rule }) {
  const k = r ? `r${r.id}` : "novo";
  return (
    <StateForm action={saveCostRuleAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="id" value={r?.id ?? ""} />
      <Field label="Município" htmlFor={`${k}-city`} className="lg:col-span-3">
        <Input id={`${k}-city`} name="city" defaultValue={r?.city} required maxLength={80} />
      </Field>
      <Field label="UF" htmlFor={`${k}-uf`}>
        <Input id={`${k}-uf`} name="uf" defaultValue={r?.uf} required maxLength={2} className="uppercase" />
      </Field>
      <Field label="ITBI (%)" htmlFor={`${k}-itbi`}>
        <Input id={`${k}-itbi`} name="itbiPct" type="number" step="0.01" min={0} max={10} defaultValue={r?.itbiPct} required />
      </Field>
      <Field label="Escritura (%)" htmlFor={`${k}-deed`}>
        <Input id={`${k}-deed`} name="deedPct" type="number" step="0.01" min={0} max={10} defaultValue={r?.deedPct} required />
      </Field>
      <Field label="Registro (%)" htmlFor={`${k}-reg`}>
        <Input id={`${k}-reg`} name="registryPct" type="number" step="0.01" min={0} max={10} defaultValue={r?.registryPct} required />
      </Field>
      <Field label="Certidões e taxas (R$)" htmlFor={`${k}-cert`}>
        <Input id={`${k}-cert`} name="certificatesFee" type="number" step="1" min={0} defaultValue={r?.certificatesFee ?? 0} required />
      </Field>
      <Field label="Avaliação e tarifas do banco (R$)" htmlFor={`${k}-bank`}>
        <Input id={`${k}-bank`} name="bankFee" type="number" step="1" min={0} defaultValue={r?.bankFee ?? 0} required />
      </Field>
      <Field label="Fonte dos valores" htmlFor={`${k}-src`} className="sm:col-span-2 lg:col-span-3" hint="Ex.: tabela de emolumentos do TJ-SP 2027 e lei municipal do ITBI.">
        <Input id={`${k}-src`} name="source" defaultValue={r?.source ?? ""} required minLength={5} maxLength={300} />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
        <Checkbox name="validated" defaultChecked={Boolean(r?.validatedAt)} label="Valores conferidos pela AF (remove o aviso de “valores de exemplo”)" />
        <SubmitButton size="sm">{r ? "Salvar regra" : "Adicionar município"}</SubmitButton>
      </div>
    </StateForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const rules = await db.select().from(s.costRules).orderBy(asc(s.costRules.city));
  return (
    <>
      <PageHeader title="Configurações" subtitle="Parâmetros usados pelas ferramentas públicas do portal." />
      <Card className="p-6">
        <CardHeader title="Taxas do planejador de custos" />
        <p className="mt-1 text-sm text-muted">
          Usadas em /comprar/planejador-de-custos. Enquanto uma regra não for marcada como conferida, a tela pública mostra “valores de exemplo”. Regras não são
          apagadas: corrija os valores e registre a fonte.
        </p>
        <ul className="mt-6 space-y-6">
          {rules.map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{r.city}/{r.uf}</h3>
                {r.validatedAt ? <Badge tone="success" pill>Conferida em {formatDate(`${r.validatedAt}T12:00:00-03:00`)}</Badge> : <Badge tone="cream" pill>Valores de exemplo</Badge>}
                <span className="text-xs text-muted">atualizada em {formatDate(r.updatedAt)}</span>
              </div>
              <RuleForm r={r} />
            </li>
          ))}
          <li className="rounded-xl border border-dashed border-hairline p-5">
            <h3 className="mb-4 font-bold">Novo município</h3>
            <RuleForm />
          </li>
        </ul>
      </Card>
    </>
  );
}
