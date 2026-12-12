import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { StateForm, SubmitButton, Switch } from "@/components/account/form-kit";
import { Field, Input, Select } from "@/components/ui/form";
import { Card, CardHeader, PageHeader } from "@/components/ui/misc";
import { db, schema as s } from "@/db";
import { FREQUENCIES } from "@/lib/saved-search";
import { requireUser } from "@/lib/session";
import { getNotificationPrefs } from "@/server/account";
import { saveProfileAction, savePrefsAction } from "@/server/account-actions";
import { changePasswordAction } from "@/server/broker-actions";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function Page() {
  const session = await requireUser();
  const [[user], prefs] = await Promise.all([
    db.select({ name: s.users.name, email: s.users.email, phone: s.users.phone }).from(s.users).where(eq(s.users.id, session.id)).limit(1),
    getNotificationPrefs(session.id),
  ]);

  return (
    <>
      <PageHeader breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Meu perfil" }]} title="Meu perfil" subtitle="Seus dados de contato, senha e avisos." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <CardHeader title="Dados pessoais" />
          <StateForm action={saveProfileAction} className="mt-4 space-y-4">
            <Field label="Nome" htmlFor="name">
              <Input id="name" name="name" defaultValue={user?.name} required minLength={3} maxLength={80} autoComplete="name" />
            </Field>
            <Field label="E-mail" htmlFor="email" hint="Para trocar o e-mail, fale com o suporte.">
              <Input id="email" value={user?.email} disabled readOnly />
            </Field>
            <Field label="Telefone / WhatsApp" htmlFor="phone">
              <Input id="phone" name="phone" defaultValue={user?.phone ?? ""} inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" />
            </Field>
            <SubmitButton>Salvar dados</SubmitButton>
          </StateForm>
        </Card>

        <Card className="p-6">
          <CardHeader title="Avisos" />
          <StateForm action={savePrefsAction} className="mt-3 space-y-1">
            <Switch name="email" label="Receber avisos por e-mail" defaultChecked={prefs.email} />
            <Switch name="portal" label="Notificações no portal" defaultChecked={prefs.portal} />
            <div className="flex items-center justify-between gap-4 border-t border-line pt-3 text-sm">
              <label htmlFor="defaultFrequency">Frequência padrão das buscas salvas</label>
              <Select id="defaultFrequency" name="defaultFrequency" defaultValue={prefs.defaultFrequency} className="h-9 w-40">
                {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.short}</option>)}
              </Select>
            </div>
            <div className="pt-3">
              <SubmitButton variant="secondary">Salvar avisos</SubmitButton>
            </div>
          </StateForm>
        </Card>

        <Card className="p-6">
          <CardHeader title="Alterar senha" />
          <StateForm action={changePasswordAction} className="mt-4 space-y-4">
            <Field label="Senha atual" htmlFor="current">
              <Input id="current" name="current" type="password" required autoComplete="current-password" />
            </Field>
            <Field label="Nova senha" htmlFor="password" hint="Mínimo de 8 caracteres, com letras e números.">
              <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
            </Field>
            <Field label="Confirme a nova senha" htmlFor="confirm">
              <Input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
            </Field>
            <SubmitButton variant="secondary">Alterar senha</SubmitButton>
          </StateForm>
        </Card>

        <Card className="p-6">
          <CardHeader title="Seus dados (LGPD)" />
          <p className="mt-3 text-sm text-muted">
            Usamos seus dados para contato com corretores, agendamento de visitas e candidaturas de locação. Documentos de locação ficam visíveis só para você e para o
            anunciante, e são apagados automaticamente após o prazo de retenção. Para pedir cópia ou exclusão dos seus dados, fale com o suporte.
          </p>
        </Card>
      </div>
    </>
  );
}
