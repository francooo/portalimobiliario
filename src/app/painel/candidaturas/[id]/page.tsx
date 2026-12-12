import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { Modal } from "@/components/broker/modal";
import { StatusBadge } from "@/components/ui/badge";
import { Field, Textarea } from "@/components/ui/form";
import { Card, CardHeader, PageHeader } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { formatCpf, RENTAL_DOC_RETENTION_DAYS, RENTAL_DOCUMENTS } from "@/lib/rental";
import { requireBroker } from "@/lib/session";
import { formatBRL, formatDate, formatDateTime } from "@/lib/utils";
import { getBrokerApplication } from "@/server/account";
import { decideApplicationAction, requestDocumentAction } from "@/server/rental-actions";

export const metadata = { title: "Analisar candidatura" };

export default async function Page({ params }: PageProps<"/painel/candidaturas/[id]">) {
  const { broker } = await requireBroker();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getBrokerApplication(broker.id, id);
  if (!data) notFound();
  const { app, property: p, docs } = data;
  const open = app.status === "em_analise";
  const ratio = app.income && app.proposedRent ? app.income / app.proposedRent : null;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Candidaturas", href: "/painel/candidaturas" }, { label: app.fullName ?? "Candidatura" }]}
        title={app.fullName ?? "Candidatura"}
        subtitle={
          <>
            Para <Link href={propertyHref(p)} className="font-medium text-ink hover:underline">#{p.code} {p.title}</Link>
            {app.submittedAt && ` · enviada em ${formatDateTime(app.submittedAt)}`}
          </>
        }
        actions={<StatusBadge status={`app_${app.status}`} />}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="p-6">
            <CardHeader title="Dados do responsável" />
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Nome completo</dt><dd className="font-semibold">{app.fullName ?? "—"}</dd></div>
              <div><dt className="text-muted">CPF</dt><dd className="font-semibold">{app.cpf ? formatCpf(app.cpf) : "—"}</dd></div>
              <div><dt className="text-muted">Telefone</dt><dd className="font-semibold">{app.phone ?? "—"}</dd></div>
              <div><dt className="text-muted">Ocupação</dt><dd className="font-semibold">{app.occupation ?? "—"}</dd></div>
              <div>
                <dt className="text-muted">Renda mensal</dt>
                <dd className="font-semibold">
                  {app.income ? formatBRL(app.income) : "—"}
                  {ratio && <span className="ml-2 text-xs font-normal text-muted">{ratio.toFixed(1).replace(".", ",")}× a proposta</span>}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <CardHeader title="Documentos" />
            {app.documentsPurgedAt ? (
              <p className="mt-4 text-sm text-muted">Arquivos apagados em {formatDate(app.documentsPurgedAt)} (prazo de retenção).</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {RENTAL_DOCUMENTS.map((def) => {
                  const d = docs.find((x) => x.kind === def.kind);
                  return (
                    <li key={def.kind} className="flex flex-wrap items-center gap-4 py-3.5">
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-cream text-sm font-bold text-amber-dark" aria-hidden>{def.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{def.label}</p>
                        <p className="text-xs text-muted">
                          {d?.uploadedAt ? `${d.fileName ?? "arquivo"} · enviado em ${formatDate(d.uploadedAt)}` : "Não enviado"}
                        </p>
                        {d?.status === "recusado" && d.note && <p className="mt-1 text-xs text-danger">Você pediu outro arquivo: {d.note}</p>}
                      </div>
                      <StatusBadge status={d?.status === "recusado" ? "doc_recusado" : d?.hasFile ? "recebido" : "pendente"} />
                      {d?.hasFile && (
                        <a href={`/api/locacao/documentos/${d.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm font-semibold text-amber-dark hover:underline">
                          Abrir <ExternalLink className="size-3.5" />
                        </a>
                      )}
                      {open && d && (
                        <Modal trigger="Pedir outro" title={`Pedir outro arquivo: ${def.label}`} triggerVariant="ghost" triggerClassName="h-9 px-3 text-sm">
                          <StateForm action={requestDocumentAction} className="space-y-4">
                            <input type="hidden" name="applicationId" value={app.id} />
                            <input type="hidden" name="docId" value={d.id} />
                            <Field label="O que está errado?" htmlFor={`note-${d.id}`} hint="O candidato recebe esse texto e pode enviar um novo arquivo.">
                              <Textarea id={`note-${d.id}`} name="note" required minLength={10} maxLength={300} placeholder="Ex.: o arquivo está ilegível; envie uma foto nítida da frente e do verso." />
                            </Field>
                            <SubmitButton>Enviar pedido</SubmitButton>
                          </StateForm>
                        </Modal>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 flex items-start gap-1.5 text-xs text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" /> Documentos pessoais: não baixe para dispositivos compartilhados nem encaminhe a terceiros. Os arquivos são apagados {RENTAL_DOC_RETENTION_DAYS} dias após a decisão.
            </p>
          </Card>

          <Card className="p-6">
            <CardHeader title="Proposta" />
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-muted">Valor proposto</dt><dd className="font-semibold">{app.proposedRent ? `${formatBRL(app.proposedRent)}/mês` : "—"}</dd></div>
              <div><dt className="text-muted">Valor anunciado</dt><dd className="font-semibold">{formatBRL(p.price)}/mês</dd></div>
              <div><dt className="text-muted">Mudança pretendida</dt><dd className="font-semibold">{app.moveInDate ? formatDate(`${app.moveInDate}T12:00:00-03:00`) : "—"}</dd></div>
              {app.message && (
                <div className="sm:col-span-3"><dt className="text-muted">Mensagem</dt><dd className="whitespace-pre-wrap">{app.message}</dd></div>
              )}
            </dl>
          </Card>
        </div>

        <aside>
          <Card className="p-6">
            <CardHeader title="Decisão" />
            {open ? (
              <StateForm action={decideApplicationAction} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={app.id} />
                <Field label="Mensagem ao candidato" htmlFor="reason" hint="Obrigatória para recusar (mínimo de 10 caracteres). Opcional ao aprovar.">
                  <Textarea id="reason" name="reason" maxLength={1000} placeholder="Ex.: Aprovado! Vou enviar a minuta do contrato por e-mail." />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <SubmitButton name="op" value="aprovar">Aprovar</SubmitButton>
                  <SubmitButton name="op" value="recusar" variant="secondary">Recusar</SubmitButton>
                </div>
              </StateForm>
            ) : (
              <div className="mt-4 space-y-2 text-sm">
                <p role="status" className="font-semibold">
                  {app.status === "aprovada"
                    ? "Candidatura aprovada. O candidato foi avisado."
                    : app.status === "recusada"
                      ? "Candidatura recusada. O candidato foi avisado."
                      : "O candidato desistiu desta candidatura."}
                </p>
                <p>
                  <StatusBadge status={`app_${app.status}`} />
                  {app.decidedAt && <span className="ml-2 text-muted">em {formatDate(app.decidedAt)}</span>}
                </p>
                {app.decisionReason && <p className="whitespace-pre-wrap text-muted">{app.decisionReason}</p>}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
