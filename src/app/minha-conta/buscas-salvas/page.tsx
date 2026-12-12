import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MoreHorizontal, Plus, Search } from "lucide-react";
import { LinkSelect } from "@/components/account/link-select";
import { StateForm, SubmitButton, Switch } from "@/components/account/form-kit";
import { Modal } from "@/components/broker/modal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Card, EmptyState, Kpi, PageHeader } from "@/components/ui/misc";
import { PROPERTY_TYPES, propertyHref, typeLabel } from "@/lib/catalog";
import { spDayKey, spTime, timeAgo } from "@/lib/dates";
import { describeFilters, FREQUENCIES, frequencyLabel } from "@/lib/saved-search";
import { requireUser } from "@/lib/session";
import { formatBRL } from "@/lib/utils";
import { getRegionOptions, getSavedSearches, SAVED_SORTS, type SavedSort } from "@/server/account";
import { savedSearchQuickAction, savePrefsAction, updateSavedSearchAction } from "@/server/account-actions";

export const metadata: Metadata = { title: "Buscas salvas e alertas" };

const FREQ_TONE = { imediata: "cream", diaria: "neutral", semanal: "neutral", pausada: "neutral" } as const;

function updatedLabel(d: Date, now: number) {
  const key = spDayKey(d);
  if (key === spDayKey(new Date(now))) return `hoje, ${spTime(d)}`;
  if (key === spDayKey(new Date(now - 86400000))) return `ontem, ${spTime(d)}`;
  return `em ${new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short", year: "numeric" }).format(d).replace(" de ", " ").replace(" de ", ", ").replace(".", "")}`;
}

export default async function Page({ searchParams }: PageProps<"/minha-conta/buscas-salvas">) {
  const user = await requireUser();
  const sp = await searchParams;
  const sort = (SAVED_SORTS.some((x) => x.value === sp.ordem) ? sp.ordem : "recentes") as SavedSort;
  const [data, regions] = await Promise.all([getSavedSearches(user.id, sort), getRegionOptions()]);
  const { kpis, prefs } = data;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Buscas salvas" }]}
        title="Buscas salvas e alertas"
        subtitle="Retome sua busca e acompanhe novas oportunidades."
        actions={<ButtonLink href="#preferencias" variant="secondary">Gerenciar notificações</ButtonLink>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Kpi label="Buscas salvas" value={data.searches.length} hint={`${kpis.active} ativa${kpis.active === 1 ? "" : "s"}`} hintTone="success" />
        <Kpi label="Novos imóveis hoje" value={kpis.newToday} hint="nas suas buscas" hintTone="success" />
        <Kpi
          label="Último alerta"
          value={kpis.lastAlert ? timeAgo(kpis.lastAlert, data.now) : "—"}
          hint={kpis.lastAlert ? (prefs.email ? "e-mail enviado" : "aviso no portal") : "nenhum ainda"}
          hintTone={kpis.lastAlert ? "success" : "muted"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <section aria-labelledby="suas-buscas">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="suas-buscas" className="text-lg font-bold">
              Suas buscas <span className="font-normal text-muted">({data.searches.length})</span>
            </h2>
            {data.searches.length > 1 && (
              <LinkSelect
                label="Ordenar buscas"
                value={sort}
                options={SAVED_SORTS.map((o) => ({ ...o, href: `/minha-conta/buscas-salvas${o.value === "recentes" ? "" : `?ordem=${o.value}`}` }))}
              />
            )}
          </div>

          {data.searches.length === 0 ? (
            <EmptyState icon={Search} title="Nenhuma busca salva" action={<ButtonLink href="/busca">Fazer uma busca</ButtonLink>}>
              Faça uma busca no portal e toque em “Salvar busca” para receber os imóveis novos sem precisar recomeçar.
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {data.searches.map((q) => {
                const parts = describeFilters(q.filters);
                const isPaused = q.frequency === "pausada";
                return (
                  <li key={q.id}>
                    <Card className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold">{q.name}</h3>
                          <p className="mt-1 text-xs text-muted">
                            {[...(q.filters.regionName ? [q.filters.regionName.split(",")[0]] : []), ...(q.filters.types?.length === 1 ? [typeLabel(q.filters.types[0]!)] : []), ...parts].join(" · ")}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Badge tone={FREQ_TONE[q.frequency]} pill>
                            {frequencyLabel(q.frequency)}
                          </Badge>
                          <details className="relative">
                            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full hover:bg-paper [&::-webkit-details-marker]:hidden" aria-label={`Mais opções para ${q.name}`}>
                              <MoreHorizontal className="size-5" />
                            </summary>
                            <div className="absolute right-0 z-10 mt-1 w-48 rounded-xl border border-line bg-white p-1 shadow-lg">
                              <form action={savedSearchQuickAction}>
                                <input type="hidden" name="id" value={q.id} />
                                <button name="op" value={isPaused ? "retomar" : "pausar"} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-paper">
                                  {isPaused ? "Retomar alertas" : "Pausar alertas"}
                                </button>
                                <button name="op" value="excluir" className="w-full rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger-bg">
                                  Excluir busca
                                </button>
                              </form>
                            </div>
                          </details>
                        </div>
                      </div>

                      <p className={q.fresh ? "mt-3 flex items-center gap-2 text-xs font-semibold text-success" : "mt-3 flex items-center gap-2 text-xs font-semibold text-muted"}>
                        <span className={q.fresh ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-line"} aria-hidden />
                        {q.fresh ? `${q.fresh} ${q.fresh === 1 ? "imóvel novo" : "imóveis novos"} desde sua última visita` : "Nenhuma novidade desde sua última visita"}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-sm">
                        <span className="text-xs text-muted">Atualizada {updatedLabel(q.updatedAt, data.now)}</span>
                        <div className="flex items-center gap-4">
                          <Modal trigger="Editar filtros" title={`Editar “${q.name}”`} triggerVariant="link" triggerClassName="text-sm">
                            <StateForm action={updateSavedSearchAction} className="grid gap-4 sm:grid-cols-2">
                              <input type="hidden" name="id" value={q.id} />
                              <Field label="Nome" htmlFor={`n-${q.id}`} className="sm:col-span-2">
                                <Input id={`n-${q.id}`} name="name" defaultValue={q.name} required minLength={3} maxLength={80} />
                              </Field>
                              <Field label="Finalidade" htmlFor={`p-${q.id}`}>
                                <Select id={`p-${q.id}`} name="purpose" defaultValue={q.filters.purpose ?? ""}>
                                  <option value="">Comprar ou alugar</option>
                                  <option value="venda">Comprar</option>
                                  <option value="aluguel">Alugar</option>
                                </Select>
                              </Field>
                              <Field label="Tipo" htmlFor={`t-${q.id}`}>
                                <Select id={`t-${q.id}`} name="type" defaultValue={q.filters.types?.length === 1 ? q.filters.types[0] : ""}>
                                  <option value="">Todos os tipos</option>
                                  {PROPERTY_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                  ))}
                                </Select>
                              </Field>
                              <Field label="Bairro" htmlFor={`r-${q.id}`} className="sm:col-span-2">
                                <Select id={`r-${q.id}`} name="region" defaultValue={regionValue(q.filters.region, regions)}>
                                  <option value="">Qualquer bairro</option>
                                  {regions.map((r) => (
                                    <option key={r.slug} value={r.slug}>{r.neighborhood}, {r.city}</option>
                                  ))}
                                </Select>
                              </Field>
                              <Field label="Preço mínimo (R$)" htmlFor={`mi-${q.id}`}>
                                <Input id={`mi-${q.id}`} name="min" type="number" min={0} step={1000} defaultValue={q.filters.min ?? ""} />
                              </Field>
                              <Field label="Preço máximo (R$)" htmlFor={`ma-${q.id}`}>
                                <Input id={`ma-${q.id}`} name="max" type="number" min={0} step={1000} defaultValue={q.filters.max ?? ""} />
                              </Field>
                              <Field label="Quartos (mínimo)" htmlFor={`qu-${q.id}`}>
                                <Select id={`qu-${q.id}`} name="quartos" defaultValue={q.filters.quartos ?? ""}>
                                  <option value="">Qualquer</option>
                                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
                                </Select>
                              </Field>
                              <Field label="Vagas (mínimo)" htmlFor={`va-${q.id}`}>
                                <Select id={`va-${q.id}`} name="vagas" defaultValue={q.filters.vagas ?? ""}>
                                  <option value="">Qualquer</option>
                                  {[1, 2, 3].map((n) => <option key={n} value={n}>{n}+</option>)}
                                </Select>
                              </Field>
                              <Field label="Frequência do alerta" htmlFor={`f-${q.id}`} className="sm:col-span-2">
                                <Select id={`f-${q.id}`} name="frequency" defaultValue={q.frequency}>
                                  {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                                </Select>
                              </Field>
                              <div className="sm:col-span-2">
                                <SubmitButton>Salvar alterações</SubmitButton>
                              </div>
                            </StateForm>
                          </Modal>
                          {/* <a> (sem prefetch): a rota marca a busca como vista */}
                          <a href={`/minha-conta/buscas-salvas/${q.id}/ver`} className="inline-flex items-center gap-1 text-sm hover:underline">
                            Ver {q.total} {q.total === 1 ? "imóvel" : "imóveis"} <ArrowRight className="size-4" />
                          </a>
                        </div>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-5 text-center">
            <Link href="/busca" className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-dark hover:underline">
              <Plus className="size-4" /> Salvar nova busca
            </Link>
          </p>
        </section>

        <aside className="space-y-6">
          <Card className="scroll-mt-24 p-6">
            <h2 id="preferencias" className="scroll-mt-24 text-lg font-bold">Preferências de alerta</h2>
            <StateForm action={savePrefsAction} className="mt-3 space-y-1">
              <Switch name="email" label="E-mail" defaultChecked={prefs.email} />
              <Switch name="portal" label="Notificações no portal" defaultChecked={prefs.portal} />
              <div className="flex items-center justify-between gap-4 border-t border-line pt-3 text-sm">
                <label htmlFor="defaultFrequency">Frequência padrão</label>
                <Select id="defaultFrequency" name="defaultFrequency" defaultValue={prefs.defaultFrequency} className="h-9 w-40">
                  {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.short}</option>)}
                </Select>
              </div>
              <p className="pt-2 text-xs text-muted">Você pode ajustar a frequência de cada busca sem perder seus filtros. Resumos diários e semanais saem pela manhã.</p>
              <div className="pt-3">
                <SubmitButton size="sm" variant="secondary">Salvar preferências</SubmitButton>
              </div>
            </StateForm>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Combina com você</h2>
              {data.searches[0] && (
                <a href={`/minha-conta/buscas-salvas/${data.searches[0].id}/ver`} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-dark hover:underline">
                  Ver mais <ArrowRight className="size-4" />
                </a>
              )}
            </div>
            {data.matches.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Quando houver imóveis publicados que combinam com suas buscas ativas, eles aparecem aqui.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {data.matches.map((p) => (
                  <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={propertyHref(p)} className="flex gap-3 rounded-lg hover:bg-paper">
                      <span className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-paper">
                        {p.cover && <Image src={p.cover} alt={p.coverAlt ?? p.title} fill sizes="112px" className="object-cover" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold">{typeLabel(p.type)} · {p.bedrooms} quartos</span>
                        <span className="block text-xs text-muted">{p.neighborhood}, {p.city}</span>
                        <span className="mt-1 block font-bold">{formatBRL(p.price)}{p.purpose === "aluguel" && <span className="text-xs font-normal text-muted">/mês</span>}</span>
                      </span>
                    </Link>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted">
                      <span>{[p.usefulArea && `${p.usefulArea} m²`, p.parking && `${p.parking} vaga${p.parking > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</span>
                      {p.isNew && <Badge tone="cream" pill>Novo</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

/** O slug da URL pode ser curto ("pinheiros"); o select usa o slug completo da região. */
function regionValue(region: string | undefined, regions: { slug: string }[]) {
  if (!region) return "";
  return regions.find((r) => r.slug === region || r.slug.startsWith(`${region}-`))?.slug ?? "";
}
