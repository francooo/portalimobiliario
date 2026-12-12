import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ArrowRight, Bath, BedDouble, Calculator, Car, CheckCircle2, Info, KeyRound, MapPin, Ruler } from "lucide-react";
import { Suspense } from "react";
import { ContactCard } from "@/components/portal/contact-card";
import { ReportDialog } from "@/components/portal/report-dialog";
import { startApplicationAction } from "@/server/rental-actions";
import { DetailTabs } from "@/components/portal/detail-tabs";
import { Gallery } from "@/components/portal/gallery";
import { MapEmbed } from "@/components/portal/map-embed";
import { PropertyMiniCard } from "@/components/portal/property-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Breadcrumb } from "@/components/ui/misc";
import { parseCodeFromSlug, PROPERTY_TYPES, typePlural } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";
import { formatBRL, slugify } from "@/lib/utils";
import { getPropertyByCode, getSimilarProperties, recordView } from "@/server/properties";

export async function generateMetadata({ params }: PageProps<"/imovel/[slug]">): Promise<Metadata> {
  const code = parseCodeFromSlug((await params).slug);
  const data = code ? await getPropertyByCode(code) : null;
  if (!data) return { title: "Imóvel não encontrado" };
  const p = data.property;
  return {
    title: `${p.title} — ${formatBRL(p.price)}`,
    description: `${p.title}. ${p.usefulArea ?? ""} m², ${p.bedrooms} quartos, ${p.parking} vagas em ${p.neighborhood}, ${p.city}.`,
    openGraph: { images: data.photos[0] ? [data.photos[0].url] : [] },
  };
}

async function Similar({ p }: { p: Parameters<typeof getSimilarProperties>[0] }) {
  const items = await getSimilarProperties(p);
  if (!items.length) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Imóveis semelhantes</h2>
        <Link href={p.purpose === "venda" ? "/comprar" : "/alugar"} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-dark underline">
          Ver mais imóveis <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((s) => (
          <PropertyMiniCard key={s.id} p={s} />
        ))}
      </div>
    </section>
  );
}

async function Contact({ propertyId, broker }: { propertyId: string; broker: Parameters<typeof ContactCard>[0]["broker"] }) {
  const user = await getSessionUser();
  return <ContactCard propertyId={propertyId} broker={broker} prefill={user ? { name: user.name ?? "", email: user.email ?? "" } : undefined} />;
}

async function PropertyDetail({ params }: PageProps<"/imovel/[slug]">) {
  const code = parseCodeFromSlug((await params).slug);
  const data = code ? await getPropertyByCode(code) : null;
  if (!data) notFound();
  const { property: p, broker, photos, amenities, regions } = data;

  const unavailable = p.status === "vendido" || p.status === "suspenso";
  if (p.status !== "publicado" && !unavailable) notFound(); // rascunho/análise não são públicos

  if (!unavailable) after(() => recordView(p.id).catch(() => {}));

  const isRent = p.purpose === "aluguel";
  const typeInfo = PROPERTY_TYPES.find((t) => t.value === p.type)!;
  const base = isRent ? "/alugar" : "/comprar";
  const address = p.showExactAddress && p.street ? `${p.street}${p.number ? `, ${p.number}` : ""}, ${p.neighborhood}` : `${p.street ? `${p.street}, ` : ""}${p.neighborhood} (localização aproximada)`;

  const facts = [
    p.usefulArea ? { icon: Ruler, label: `${p.usefulArea} m²` } : null,
    { icon: BedDouble, label: `${p.bedrooms} quarto${p.bedrooms !== 1 ? "s" : ""}` },
    { icon: Car, label: `${p.parking} vaga${p.parking !== 1 ? "s" : ""}` },
    { icon: Bath, label: `${p.bathrooms} banheiro${p.bathrooms !== 1 ? "s" : ""}` },
  ].filter(Boolean) as { icon: typeof Ruler; label: string }[];

  const characteristics: [string, string | number | null | undefined][] = [
    ["Tipo", typeInfo.label],
    ["Finalidade", isRent ? "Aluguel" : "Venda"],
    ["Área útil", p.usefulArea ? `${p.usefulArea} m²` : null],
    ["Área total", p.totalArea ? `${p.totalArea} m²` : null],
    ["Quartos", p.bedrooms],
    ["Suítes", p.suites],
    ["Banheiros", p.bathrooms],
    ["Vagas", p.parking],
    ["Andar", p.floor],
    ["Ano de construção", p.yearBuilt],
    ["Código", `#${p.code}`],
  ];

  return (
    <main className="mx-auto max-w-[1240px] px-6 py-6">
      <Breadcrumb
        items={[
          { label: "Início", href: "/" },
          { label: isRent ? "Alugar" : "Comprar", href: base },
          { label: typeInfo.pluralLabel, href: `${base}/${typePlural(p.type)}` },
          { label: p.neighborhood, href: `${base}/${typePlural(p.type)}/${slugify(p.neighborhood)}` },
        ]}
      />

      {unavailable && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-cream px-4 py-3 text-sm font-medium">
          <Info className="size-5 text-amber-dark" /> Este imóvel foi {p.status === "vendido" ? (isRent ? "alugado" : "vendido") : "retirado do ar"}. Veja opções semelhantes abaixo.
        </p>
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="min-w-0 space-y-6">
          <Gallery photos={photos.map((ph) => ({ url: ph.url, alt: ph.alt }))} title={p.title} />

          {/* Preço e atributos sempre acima da dobra */}
          <div>
            <p className="text-[2rem] font-extrabold tracking-tight">
              {formatBRL(p.price)}
              {isRent && <span className="text-lg font-medium text-muted">/mês</span>}
            </p>
            <p className="text-sm text-muted">
              {[p.condoFee ? `Condomínio ${formatBRL(p.condoFee)}` : null, p.iptu ? `IPTU ${formatBRL(p.iptu)}/mês` : null].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-2 text-xl font-bold">{p.title}</h1>
            <div className="mt-4 flex flex-wrap gap-3">
              {facts.map((f) => (
                <span key={f.label} className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm">
                  <f.icon className="size-5" strokeWidth={1.6} /> {f.label}
                </span>
              ))}
            </div>
          </div>

          <DetailTabs
            tabs={[
              {
                id: "sobre",
                label: "Sobre o imóvel",
                content: (
                  <div className="space-y-5">
                    <p className="max-w-[75ch] leading-relaxed whitespace-pre-line">{p.description}</p>
                    {amenities.length > 0 && (
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {amenities.map((a) => (
                          <li key={a.slug} className="flex items-center gap-2.5">
                            <CheckCircle2 className="size-5 fill-amber text-white" /> {a.label}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ),
              },
              {
                id: "caracteristicas",
                label: "Características",
                content: (
                  <dl className="grid gap-x-8 sm:grid-cols-2">
                    {characteristics
                      .filter(([, v]) => v !== null && v !== undefined && v !== "")
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between border-b border-line py-2.5 text-sm">
                          <dt className="text-muted">{k}</dt>
                          <dd className="font-medium">{v}</dd>
                        </div>
                      ))}
                  </dl>
                ),
              },
              {
                id: "localizacao",
                label: "Localização",
                content: <p className="text-sm text-muted">Veja o mapa logo abaixo. O endereço exato é informado pelo corretor no agendamento da visita.</p>,
              },
              {
                id: "financiamento",
                label: isRent ? "Condições" : "Financiamento",
                content: isRent ? (
                  <p className="text-sm">
                    Total mensal estimado: <b>{formatBRL(p.price + (p.condoFee ?? 0) + (p.iptu ?? 0))}</b> (aluguel + condomínio + IPTU). Seguro e taxas variam por contrato.
                  </p>
                ) : (
                  <div className="space-y-3 text-sm">
                    <p>{p.acceptsFinancing ? "O proprietário aceita financiamento." : "Consulte o corretor sobre financiamento."} {p.acceptsExchange && "Aceita permuta."}</p>
                    <ButtonLink href={`/comprar/planejador-de-custos?valor=${p.price}&cidade=${encodeURIComponent(p.city)}`} variant="outline" size="sm">
                      Simular custos da compra
                    </ButtonLink>
                  </div>
                ),
              },
            ]}
          />

          <section>
            <h2 className="text-lg font-bold">Localização</h2>
            <p className="mt-1 mb-3 flex items-center gap-1.5 text-sm">
              <MapPin className="size-4" /> {address}
            </p>
            {p.lat != null && p.lng != null ? (
              <MapEmbed lat={p.lat} lng={p.lng} marker={p.showExactAddress} title={`Mapa de ${p.neighborhood}`} />
            ) : (
              <p className="text-sm text-muted">Mapa indisponível para este imóvel.</p>
            )}
          </section>
        </div>

        {/* Coluna do corretor: fixa na rolagem */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          {!unavailable && (
            <Suspense fallback={<div className="card h-[460px] animate-pulse" />}>
              <Contact
                propertyId={p.id}
                broker={{
                  slug: broker.slug,
                  displayName: broker.displayName,
                  personName: broker.personName,
                  agency: broker.agency,
                  creci: broker.creci,
                  creciUf: broker.creciUf,
                  ratingAvg: broker.ratingAvg,
                  ratingCount: broker.ratingCount,
                  avatarUrl: broker.avatarUrl,
                  verified: broker.verified,
                }}
              />
            </Suspense>
          )}
          {!unavailable && p.purpose === "aluguel" && (
            <div className="card p-6">
              <h2 className="text-lg font-bold">Quer alugar este imóvel?</h2>
              <p className="mt-1 text-sm text-muted">Envie seus dados, documentos e proposta em um só lugar. Você acompanha a análise pela sua conta.</p>
              <form action={startApplicationAction} className="mt-4">
                <input type="hidden" name="propertyId" value={p.id} />
                <Button type="submit" variant="dark" block>
                  <KeyRound className="size-4" /> Quero alugar
                </Button>
              </form>
            </div>
          )}
          {!unavailable && p.purpose === "venda" && (
            <Link
              href={`/comprar/planejador-de-custos?valor=${p.price}&cidade=${encodeURIComponent(`${p.city}-${p.uf}`)}`}
              className="card flex items-center gap-4 p-5 hover:border-amber"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-cream text-amber-dark">
                <Calculator className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">Quanto custa comprar este imóvel?</span>
                <span className="block text-sm text-muted">Estime ITBI, escritura e registro.</span>
              </span>
              <ArrowRight className="ml-auto size-5 shrink-0 text-muted" />
            </Link>
          )}
          {!unavailable && <ReportDialog propertyId={p.id} />}
          {regions.length > 0 && (
            <div className="card p-6">
              <h2 className="text-lg font-bold">Regiões atendidas</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {regions.map((r) => (
                  <Link key={r.id} href={`${base}/${slugify(r.neighborhood)}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:border-amber">
                    <MapPin className="size-4" /> {r.neighborhood}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <Suspense fallback={<div className="h-56" />}>
            <Similar p={{ id: p.id, purpose: p.purpose, type: p.type, regionId: p.regionId, price: p.price }} />
          </Suspense>
        </aside>
      </div>
    </main>
  );
}

export default function Page(props: PageProps<"/imovel/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] max-w-[1240px] animate-pulse px-6 py-6" />}>
      <PropertyDetail {...props} />
    </Suspense>
  );
}
