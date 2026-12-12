import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { DocUpload } from "@/components/account/doc-upload";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Avatar, Card, PageHeader, Progress, Stepper } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { formatCpf, RENTAL_DOC_RETENTION_DAYS, RENTAL_DOCUMENTS, RENTAL_STEPS } from "@/lib/rental";
import { requireUser } from "@/lib/session";
import { cn, formatBRL, formatDate } from "@/lib/utils";
import { getMyApplication } from "@/server/account";
import { cancelApplicationAction, savePersonalAction, saveProposalAction } from "@/server/rental-actions";

export const metadata: Metadata = { title: "Sua candidatura de locação" };

type App = NonNullable<Awaited<ReturnType<typeof getMyApplication>>>;

const isSent = (d: App["docs"][number] | undefined) => !!d && (d.hasFile || d.status === "recebido") && d.status !== "recusado";

export default async function Page({ params, searchParams }: PageProps<"/minha-conta/locacao/[id]">) {
  const user = await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getMyApplication(user.id, id);
  if (!data) notFound();

  const { app, property: p, broker, docs } = data;
  const draft = app.status === "rascunho";
  const sentCount = RENTAL_DOCUMENTS.filter((d) => isSent(docs.find((x) => x.kind === d.kind))).length;
  const allSent = sentCount === RENTAL_DOCUMENTS.length;
  const asked = Number(sp.etapa);
  const step = draft ? (asked >= 1 && asked <= 3 ? Math.min(asked, Math.max(app.step, 1)) : app.step) : 3;
  const today = data.today;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Minha locação", href: "/minha-conta/locacao" }, { label: "Candidatura" }]}
        title="Sua candidatura de locação"
        subtitle="Envie seus dados e acompanhe a proposta pelo mesmo lugar."
        actions={<StatusBadge status={`app_${app.status}`} />}
      />

      {sp.enviada === "1" && app.status === "em_analise" && (
        <p role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-success-bg px-4 py-3 text-sm font-medium text-success">
          <CheckCircle2 className="size-5" /> Candidatura enviada. O anunciante foi avisado e a resposta aparece aqui e nas suas notificações.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{p.title}</h2>
                <p className="text-sm text-muted">
                  {p.street ? `${p.street}, ` : ""}
                  {p.neighborhood}, {p.city} · Código AF-{p.code}
                </p>
              </div>
              <p className="text-right">
                <span className="text-xl font-bold">{formatBRL(p.price)}</span> <span className="text-sm text-muted">/mês</span>
                <span className="block text-xs text-muted">+ condomínio e IPTU</span>
              </p>
            </div>
            <div className="mt-5 border-b border-line pb-5">
              <Stepper steps={RENTAL_STEPS} current={draft ? step : 4} />
            </div>

            {/* ---------- Etapa 1 ---------- */}
            {draft && step === 1 && (
              <StateForm action={savePersonalAction} className="mt-5 grid gap-4 sm:grid-cols-2">
                <input type="hidden" name="id" value={app.id} />
                <div className="sm:col-span-2">
                  <h3 className="font-bold">Dados do responsável</h3>
                  <p className="text-sm text-muted">Quem vai assinar o contrato. Usamos só para esta candidatura.</p>
                </div>
                <Field label="Nome completo" htmlFor="fullName" className="sm:col-span-2">
                  <Input id="fullName" name="fullName" defaultValue={app.fullName ?? ""} required minLength={5} maxLength={120} autoComplete="name" />
                </Field>
                <Field label="CPF" htmlFor="cpf">
                  <Input id="cpf" name="cpf" defaultValue={app.cpf ? formatCpf(app.cpf) : ""} required inputMode="numeric" placeholder="000.000.000-00" maxLength={14} />
                </Field>
                <Field label="Telefone / WhatsApp" htmlFor="phone">
                  <Input id="phone" name="phone" defaultValue={app.phone ?? ""} required inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" />
                </Field>
                <Field label="Ocupação" htmlFor="occupation">
                  <Input id="occupation" name="occupation" defaultValue={app.occupation ?? ""} required maxLength={80} placeholder="Ex.: Analista de sistemas" />
                </Field>
                <Field label="Renda mensal (R$)" htmlFor="income" hint="Renda bruta somada de quem vai morar.">
                  <Input id="income" name="income" type="number" min={1} step="0.01" defaultValue={app.income ?? ""} required />
                </Field>
                <div className="flex justify-end sm:col-span-2">
                  <SubmitButton>
                    Continuar para documentos <ArrowRight className="size-4" />
                  </SubmitButton>
                </div>
              </StateForm>
            )}

            {/* ---------- Etapa 2 (e resumo dos documentos depois do envio) ---------- */}
            {(step >= 2 || !draft) && (
              <div className="mt-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">Documentos do responsável</h3>
                    <p className="text-sm text-muted">Anexe arquivos legíveis em PDF, JPG ou PNG (até 4 MB).</p>
                  </div>
                  <Badge tone={allSent ? "success" : "cream"} pill>
                    {sentCount} de {RENTAL_DOCUMENTS.length} enviados
                  </Badge>
                </div>
                {app.documentsPurgedAt ? (
                  <p className="mt-4 rounded-lg bg-paper p-3 text-sm text-muted">
                    Os arquivos desta candidatura foram apagados em {formatDate(app.documentsPurgedAt)}, conforme o prazo de retenção.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-line">
                    {RENTAL_DOCUMENTS.map((def) => {
                      const d = docs.find((x) => x.kind === def.kind);
                      const sent = isSent(d);
                      const refused = d?.status === "recusado";
                      const canUpload = draft || refused;
                      return (
                        <li key={def.kind} className="flex flex-wrap items-center gap-4 py-3.5">
                          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-cream text-sm font-bold text-amber-dark" aria-hidden>
                            {def.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">{def.label}</p>
                            <p className="truncate text-xs text-muted">
                              {sent && d?.uploadedAt ? (
                                <>
                                  {d.hasFile ? (
                                    <a href={`/api/locacao/documentos/${d.id}`} target="_blank" rel="noopener" className="hover:underline">
                                      {d.fileName ?? "arquivo"}
                                    </a>
                                  ) : (
                                    d.fileName
                                  )}{" "}
                                  · enviado em {formatDate(d.uploadedAt)}
                                </>
                              ) : (
                                def.hint
                              )}
                            </p>
                            {refused && d?.note && <p className="mt-1 text-xs font-medium text-danger">O anunciante pediu outro arquivo: {d.note}</p>}
                          </div>
                          <StatusBadge status={refused ? "doc_recusado" : sent ? "recebido" : "pendente"} />
                          {canUpload && (sent || refused) && <DocUpload applicationId={app.id} kind={def.kind} label={def.label} />}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {draft &&
                  (() => {
                    const next = RENTAL_DOCUMENTS.find((def) => !isSent(docs.find((x) => x.kind === def.kind)));
                    return next ? (
                      <div className="mt-3">
                        <DocUpload applicationId={app.id} kind={next.kind} label={next.label} variant="dropzone" />
                      </div>
                    ) : null;
                  })()}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <ShieldCheck className="size-4" /> Seus arquivos ficam restritos às pessoas envolvidas na candidatura.
                  </p>
                  {draft && (
                    <div className="flex flex-wrap gap-2">
                      <ButtonLink href={`/minha-conta/locacao/${app.id}?etapa=1`} variant="ghost" size="sm">
                        <ArrowLeft className="size-4" /> Dados pessoais
                      </ButtonLink>
                      {allSent ? (
                        <ButtonLink href={`/minha-conta/locacao/${app.id}?etapa=3#proposta`}>
                          Continuar para proposta <ArrowRight className="size-4" />
                        </ButtonLink>
                      ) : (
                        <Button disabled title="Envie os três documentos para continuar">
                          Continuar para proposta <ArrowRight className="size-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>

          {/* ---------- Etapa 3: proposta ---------- */}
          <Card className={cn("scroll-mt-24 p-6", draft && step < 3 && "opacity-80")}>
            <div id="proposta" className="flex items-start justify-between gap-3 scroll-mt-24">
              <div>
                <h2 className="text-lg font-bold">Proposta de locação</h2>
                <p className="text-sm text-muted">Faça uma proposta para análise do anunciante.</p>
              </div>
              <Badge tone="neutral" pill>Etapa 3</Badge>
            </div>
            {draft ? (
              <StateForm action={saveProposalAction} className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <input type="hidden" name="id" value={app.id} />
                <Field label="Valor mensal proposto (R$)" htmlFor="proposedRent">
                  <Input id="proposedRent" name="proposedRent" type="number" min={1} step="0.01" defaultValue={app.proposedRent ?? p.price} />
                </Field>
                <Field label="Data pretendida para mudança" htmlFor="moveInDate">
                  <Input id="moveInDate" name="moveInDate" type="date" min={today} defaultValue={app.moveInDate ?? ""} />
                </Field>
                <Field label="Mensagem para o anunciante" htmlFor="message" className="sm:col-span-2">
                  <Textarea id="message" name="message" maxLength={1000} defaultValue={app.message ?? ""} className="min-h-20" placeholder="Conte um pouco sobre você e quem vai morar no imóvel." />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                  <p className="text-xs text-muted">Proposta sujeita à análise e aceite do anunciante.</p>
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton variant="secondary" name="intent" value="rascunho">Salvar rascunho</SubmitButton>
                    <SubmitButton name="intent" value="enviar" variant={step === 3 ? "primary" : "secondary"} disabled={!allSent || app.step < 2}>Enviar candidatura</SubmitButton>
                  </div>
                </div>
              </StateForm>
            ) : (
              <dl className="mt-4 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Valor mensal proposto</dt>
                  <dd className="font-semibold">{app.proposedRent ? formatBRL(app.proposedRent) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Mudança pretendida</dt>
                  <dd className="font-semibold">{app.moveInDate ? formatDate(`${app.moveInDate}T12:00:00-03:00`) : "—"}</dd>
                </div>
                {app.message && (
                  <div className="sm:col-span-2">
                    <dt className="text-muted">Mensagem</dt>
                    <dd className="whitespace-pre-wrap">{app.message}</dd>
                  </div>
                )}
              </dl>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="overflow-hidden p-0">
            <Link href={propertyHref(p)} className="relative block h-44 bg-paper">
              {data.cover && <Image src={data.cover} alt={p.title} fill sizes="400px" className="object-cover" />}
            </Link>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <Badge tone="cream" pill>Aluguel</Badge>
                <span className="text-xs text-muted">AF-{p.code}</span>
              </div>
              <Link href={propertyHref(p)} className="mt-3 block font-bold hover:underline">{p.title}</Link>
              <p className="text-xs text-muted">
                {[p.usefulArea && `${p.usefulArea} m²`, p.parking && `${p.parking} vaga${p.parking > 1 ? "s" : ""}`, p.bathrooms && `${p.bathrooms} banheiro${p.bathrooms > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-3 text-xl font-bold">
                {formatBRL(p.price)} <span className="text-sm font-normal text-muted">/mês</span>
              </p>
              <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Condomínio</dt>
                  <dd className="font-semibold">{p.condoFee ? `${formatBRL(p.condoFee)}/mês` : "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">IPTU</dt>
                  <dd className="font-semibold">{p.iptu ? `${formatBRL(p.iptu)}/mês` : "—"}</dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">Andamento da análise</h2>
              <StatusBadge status={`app_${app.status}`} />
            </div>
            <Progress value={(sentCount / RENTAL_DOCUMENTS.length) * 100} className="mt-4" />
            <p className="mt-2 flex justify-between text-sm text-muted">
              <span>Documentos recebidos</span>
              <span>
                {sentCount} de {RENTAL_DOCUMENTS.length}
              </span>
            </p>
            {app.decisionReason && (app.status === "aprovada" || app.status === "recusada") && (
              <p className={cn("mt-3 rounded-lg p-3 text-sm", app.status === "aprovada" ? "bg-success-bg text-success" : "bg-danger-bg text-danger")}>
                {app.status === "aprovada" ? "Mensagem do anunciante: " : "Motivo: "}
                {app.decisionReason}
              </p>
            )}
            <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
              <Avatar name={broker.name} src={broker.avatar} size={40} />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Anunciante</p>
                <Link href={`/corretores/${broker.slug}`} className="text-muted hover:underline">
                  {broker.agency ?? broker.name}
                </Link>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">As próximas atualizações aparecem nesta tela e também em suas notificações.</p>
            {(app.status === "rascunho" || app.status === "em_analise") && (
              <form action={cancelApplicationAction} className="mt-4">
                <input type="hidden" name="id" value={app.id} />
                <Button type="submit" variant="ghost" size="sm" className="text-danger">
                  Desistir da candidatura
                </Button>
              </form>
            )}
          </Card>

          <p className="rounded-xl bg-cream/60 p-4 text-xs text-muted">
            Seus dados pessoais e documentos são tratados conforme a LGPD e a política de privacidade do portal. Só você e o anunciante deste imóvel veem os
            arquivos, que são apagados {RENTAL_DOC_RETENTION_DAYS} dias após a decisão.
          </p>
        </aside>
      </div>
    </>
  );
}
