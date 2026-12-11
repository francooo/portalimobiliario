import { eq } from "drizzle-orm";
import { ActionForm } from "@/components/broker/action-form";
import { PasswordInput } from "@/components/auth/password-input";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { Card, PageHeader } from "@/components/ui/misc";
import { db, schema as s } from "@/db";
import { requireBroker } from "@/lib/session";
import { changePasswordAction, saveAccountAction } from "@/server/broker-actions";

export const metadata = { title: "Configurações" };

export default async function Page() {
  const { user } = await requireBroker();
  const [[me], [prefs]] = await Promise.all([
    db.select({ name: s.users.name, email: s.users.email, phone: s.users.phone }).from(s.users).where(eq(s.users.id, user.id)).limit(1),
    db.select({ email: s.notificationPrefs.email }).from(s.notificationPrefs).where(eq(s.notificationPrefs.userId, user.id)).limit(1),
  ]);
  return (
    <>
      <PageHeader breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Configurações" }]} title="Configurações" subtitle="Dados da conta, notificações e senha." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-bold">Conta</h2>
          <ActionForm action={saveAccountAction} submitLabel="Salvar dados">
            <Field label="Nome" htmlFor="name">
              <Input id="name" name="name" required maxLength={120} defaultValue={me?.name ?? ""} />
            </Field>
            <Field label="E-mail" htmlFor="email" hint="Para trocar o e-mail de acesso, fale com o suporte.">
              <Input id="email" value={me?.email ?? ""} disabled readOnly />
            </Field>
            <Field label="Telefone" htmlFor="phone">
              <Input id="phone" name="phone" type="tel" maxLength={20} defaultValue={me?.phone ?? ""} />
            </Field>
            <Checkbox name="emailAlerts" defaultChecked={prefs?.email ?? true} label="Receber por e-mail avisos de novos leads, visitas e moderação" />
          </ActionForm>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-bold">Alterar senha</h2>
          <ActionForm action={changePasswordAction} submitLabel="Alterar senha">
            <Field label="Senha atual" htmlFor="current">
              <PasswordInput id="current" name="current" autoComplete="current-password" required />
            </Field>
            <Field label="Nova senha" htmlFor="password" hint="8+ caracteres, com letra e número.">
              <PasswordInput id="password" name="password" autoComplete="new-password" required />
            </Field>
            <Field label="Confirmar nova senha" htmlFor="confirm">
              <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
            </Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
