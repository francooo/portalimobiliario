import Image from "next/image";
import Link from "next/link";
import { Bath, BedDouble, Calendar, Car, Download, Eye, MapPin, Ruler, Search, X } from "lucide-react";
import { ModerationForm } from "@/components/admin/moderation-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Avatar, EmptyState, PageHeader, Pagination } from "@/components/ui/misc";
import { PROPERTY_TYPES, propertyHref, typeLabel } from "@/lib/catalog";
import { requireAdmin } from "@/lib/session";
import { cn, formatBRL, formatDateTime } from "@/lib/utils";
import { MOD_TABS, getModerationPreview, getModerationQueue, type ModTab } from "@/server/admin";
import { quickApproveAction, resolveReportAction } from "@/server/admin-actions";
import { getRegionOptions } from "@/server/regions";

export const metadata = { title: "Moderação de anúncios" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function Page({ searchParams }: PageProps<"/admin/anuncios">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const tab = (MOD_TABS.find((t) => t.key === one(sp.aba))?.key ?? "pendentes") as ModTab;
  const q = one(sp.q)?.slice(0, 80) ?? "";
  const type = PROPERTY_TYPES.some((t) => t.value === one(sp.tipo)) ? one(sp.tipo)! : "";
  const regionId = Number(one(sp.regiao)) || 0;
  const page = Math.max(1, Number(one(sp.p)) || 1);
  const selected = one(sp.id);

  const [data, regions, preview] = await Promise.all([
    getModerationQueue({ tab, q, type: type || undefined, regionId: regionId || undefined, page }),
    getRegionOptions(),
    selected && UUID.test(selected) ? getModerationPreview(selected) : Promise.resolve(null),
  ]);

  const href = (o: { aba?: string; p?: number; id?: string | null; acao?: string }) => {
    const u = new URLSearchParams();
    const a = o.aba ?? tab;
    if (a !== "pendentes") u.set("aba", a);
    if (q) u.set("q", q);
    if (type) u.set("tipo", type);
    if (regionId) u.set("regiao", String(regionId));
    const pg = o.p ?? (o.aba ? 1 : page);
    if (pg > 1) u.set("p", String(pg));
    if (o.id) u.set("id", o.id);
    if (o.acao) u.set("acao", o.acao);
    const str = u.toString();
    return `/admin/anuncios${str ? `?${str}` : ""}`;
  };
  const pendingCount = data.tabCounts.pendentes;

  return (
    <div className={cn("grid gap-6", preview && "2xl:grid-cols-[1fr_400px]")}>
      <div className="min-w-0">
        <PageHeader
          title="Moderação de anúncios"
          subtitle={`${pendingCount} anúncio${pendingCount === 1 ? "" : "s"} aguardando aprovação`}
          actions={
            <ButtonLink href={`/admin/anuncios/exportar?aba=${tab}`} variant="outline" prefetch={false}>
              <Download className="size-5" /> Exportar
            </ButtonLink>
          }
        />

        <nav aria-label="Abas da moderação" className="mb-5 flex gap-6 overflow-x-auto border-b border-line">
          {MOD_TABS.map((t) => (
            <Link
              key={t.key}
              href={href({ aba: t.key })}
              aria-current={t.key === tab ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-[15px] whitespace-nowrap",
                t.key === tab ? "border-amber font-semibold" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              {data.tabCounts[t.key] > 0 && (
                <span className={cn("rounded-full px-2 text-xs font-bold", t.key === tab ? "bg-amber" : "bg-neutral-bg")}>{data.tabCounts[t.key]}</span>
              )}
            </Link>
          ))}
        </nav>

        <form action="/admin/anuncios" className="mb-5 flex flex-wrap gap-3">
          {tab !== "pendentes" && <input type="hidden" name="aba" value={tab} />}
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por código, corretor ou bairro"
              aria-label="Buscar anúncios"
              className="h-11 w-full rounded-lg border border-hairline bg-white pr-3 pl-10 text-sm focus:border-amber focus:outline-none"
            />
          </div>
          <Select name="tipo" defaultValue={type} aria-label="Tipo" className="w-48">
            <option value="">Todos os tipos</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
          <Select name="regiao" defaultValue={regionId || ""} aria-label="Região" className="w-56">
            <option value="">Todas as regiões</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="dark">
            Filtrar
          </Button>
        </form>

        <div className="card overflow-x-auto">
          {data.items.length ? (
            <table className={cn("w-full text-left text-sm", preview ? "min-w-[680px]" : "min-w-[900px]")}>
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="px-4 py-3 font-semibold">Imóvel</th>
                  <th className="px-4 py-3 font-semibold">Corretor</th>
                  <th className="px-4 py-3 font-semibold">Preço</th>
                  <th className={cn("px-4 py-3 font-semibold", preview && "hidden")}>Região</th>
                  <th className={cn("px-4 py-3 font-semibold", preview && "hidden")}>{tab === "pendentes" ? "Enviado em" : "Atualizado em"}</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id} className={cn("border-b border-line last:border-0", r.id === selected && "bg-cream/60")}>
                    <td className="px-4 py-3">
                      <Link href={href({ id: r.id })} className="flex items-center gap-3">
                        <span className="relative block h-14 w-[72px] shrink-0 overflow-hidden rounded-lg bg-paper">
                          {r.cover && <Image src={r.cover} alt="" fill sizes="72px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 font-semibold">{r.title}</span>
                          <span className="text-muted">
                            #{r.code}
                            {preview && ` · ${r.neighborhood}`}
                          </span>
                          {r.reports > 0 && <span className="ml-2 text-xs font-semibold text-danger">{r.reports} denúncia(s)</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2">
                        <Avatar name={r.brokerName} size={36} />
                        <span>
                          <span className="block">{r.brokerName}</span>
                          <span className={cn("block text-xs whitespace-nowrap", r.creciStatus === "validado" ? "text-muted" : "font-semibold text-amber-dark")}>
                            CRECI {r.creci}-{r.creciUf}
                            {r.creciStatus !== "validado" && ` · ${r.creciStatus === "pendente" ? "pendente" : "recusado"}`}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatBRL(r.price)}</td>
                    <td className={cn("px-4 py-3", preview && "hidden")}>
                      {r.neighborhood}, {r.uf}
                    </td>
                    <td className={cn("px-4 py-3 whitespace-nowrap", preview && "hidden")}>{formatDateTime((tab === "pendentes" ? r.submittedAt : r.updatedAt) ?? r.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {r.status === "em_analise" && r.creciStatus === "validado" && (
                          <form action={quickApproveAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <Button type="submit" size="sm" variant="outline" className="border-success text-success">
                              Aprovar
                            </Button>
                          </form>
                        )}
                        {r.status === "em_analise" && (
                          <ButtonLink href={href({ id: r.id, acao: "recusar" })} size="sm" variant="outline">
                            Recusar
                          </ButtonLink>
                        )}
                        <Link href={href({ id: r.id })} className="grid size-9 place-items-center rounded-lg hover:bg-paper" aria-label={`Prévia de #${r.code}`}>
                          <Eye className="size-5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-6">
              <EmptyState title={tab === "pendentes" ? "Fila vazia" : "Nada por aqui"}>
                {q || type || regionId ? "Nenhum anúncio com esses filtros." : "Nenhum anúncio nesta aba."}
              </EmptyState>
            </div>
          )}
          {data.items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-4 py-3">
              <p className="text-sm text-muted">
                Mostrando {data.items.length} de {data.total} anúncios
              </p>
              <Pagination page={page} totalPages={data.totalPages} hrefFor={(p) => href({ p })} />
            </div>
          )}
        </div>
      </div>

      {preview && (
        <aside aria-label="Prévia do anúncio" className="card h-fit space-y-5 p-6 2xl:sticky 2xl:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Prévia do anúncio</h2>
            <Link href={href({ id: null })} className="grid size-9 place-items-center rounded-full hover:bg-paper" aria-label="Fechar prévia">
              <X className="size-5" />
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-paper">
            {preview.photos[0] && <Image src={preview.photos[0].url} alt={preview.photos[0].alt ?? ""} fill sizes="400px" className="object-cover" />}
            <span className="absolute right-2 bottom-2 rounded-md bg-ink/80 px-2 py-0.5 text-xs text-white">{preview.photos.length} fotos</span>
          </div>
          {preview.photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {preview.photos.slice(1, 12).map((ph, i) => (
                <span key={i} className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-md bg-paper">
                  <Image src={ph.url} alt="" fill sizes="64px" className="object-cover" />
                </span>
              ))}
            </div>
          )}
          <div>
            <h3 className="text-xl font-bold">{preview.property.title}</h3>
            <p className="text-sm text-muted">
              #{preview.property.code} · {typeLabel(preview.property.type)} · {preview.property.purpose === "venda" ? "Venda" : "Aluguel"}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <BedDouble className="size-4" /> {preview.property.bedrooms} quartos
              </span>
              <span className="inline-flex items-center gap-1">
                <Bath className="size-4" /> {preview.property.bathrooms}
              </span>
              {preview.property.usefulArea && (
                <span className="inline-flex items-center gap-1">
                  <Ruler className="size-4" /> {preview.property.usefulArea} m²
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Car className="size-4" /> {preview.property.parking} vagas
              </span>
            </p>
          </div>
          <dl className="divide-y divide-line border-y border-line text-sm">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-muted">Corretor</dt>
              <dd className="text-right">
                <span className="block font-semibold">{preview.owner.name}</span>
                <span className="text-xs text-muted">
                  {preview.broker.displayName} · CRECI {preview.broker.creci}-{preview.broker.creciUf}
                </span>
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-muted">Preço</dt>
              <dd className="text-right">
                <span className="block text-lg font-bold">{formatBRL(preview.property.price)}</span>
                {preview.priceCheck.perM2 && <span className="text-xs text-muted">{formatBRL(preview.priceCheck.perM2)}/m²</span>}
                {preview.priceCheck.median && (
                  <span className="block text-xs text-muted">
                    Mediana do bairro: {formatBRL(preview.priceCheck.median)}/m² ({preview.priceCheck.base} anúncios)
                  </span>
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-muted">Região</dt>
              <dd className="inline-flex items-center gap-1">
                <MapPin className="size-4" /> {preview.property.neighborhood}, {preview.property.uf}
              </dd>
            </div>
            <div className="flex justify-between gap-3 py-2.5">
              <dt className="text-muted">Enviado em</dt>
              <dd className="inline-flex items-center gap-1">
                <Calendar className="size-4" /> {preview.property.submittedAt ? formatDateTime(preview.property.submittedAt) : "—"}
              </dd>
            </div>
          </dl>
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Descrição completa</summary>
            <p className="mt-2 whitespace-pre-wrap text-muted">{preview.property.description || "Sem descrição."}</p>
          </details>
          {preview.property.status === "publicado" && (
            <Link href={propertyHref(preview.property)} target="_blank" className="text-sm font-semibold text-amber-dark hover:underline">
              Ver no portal
            </Link>
          )}

          {preview.reports.length > 0 && (
            <div className="rounded-lg border border-danger/30 bg-danger-bg p-3 text-sm">
              <p className="font-semibold text-danger">{preview.reports.length} denúncia(s) em aberto</p>
              <ul className="mt-2 space-y-2">
                {preview.reports.map((rp) => (
                  <li key={rp.id} className="flex items-start justify-between gap-2">
                    <span>
                      {rp.reason}
                      <span className="block text-xs text-muted">{formatDateTime(rp.createdAt)}</span>
                    </span>
                    <form action={resolveReportAction}>
                      <input type="hidden" name="id" value={rp.id} />
                      <button type="submit" className="text-xs font-semibold underline">
                        Arquivar
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ModerationForm
            key={preview.property.id}
            id={preview.property.id}
            status={preview.property.status}
            checklist={preview.checklist}
            blockers={preview.blockers}
            startWithReason={one(sp.acao) === "recusar"}
          />

          {preview.history.length > 0 && (
            <div className="border-t border-line pt-4 text-sm">
              <p className="mb-2 font-semibold">Histórico</p>
              <ul className="space-y-2">
                {preview.history.map((h, i) => (
                  <li key={i}>
                    <StatusBadge status={{ aprovar: "publicado", recusar: "recusado", correcao: "correcao", suspender: "suspenso" }[h.action]} />{" "}
                    <span className="text-muted">
                      {formatDateTime(h.createdAt)} · {h.admin ?? "Admin"}
                    </span>
                    {h.reason && <p className="text-muted">“{h.reason}”</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
