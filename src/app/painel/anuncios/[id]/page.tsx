import { notFound } from "next/navigation";
import { ListingWizard, type WizardValues } from "@/components/broker/listing-wizard";
import { loadWizardOptions } from "@/components/broker/wizard-options";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { requireBroker } from "@/lib/session";
import { getListingForEdit } from "@/server/broker";

export const metadata = { title: "Editar anúncio" };

const str = (n: number | null | undefined) => (n == null ? "" : String(n));
const UUID = /^[0-9a-f-]{36}$/i;

export default async function Page({ params, searchParams }: PageProps<"/painel/anuncios/[id]">) {
  const { broker } = await requireBroker();
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const data = await getListingForEdit(broker.id, id);
  if (!data) notFound();
  const p = data.property;

  const header = (
    <PageHeader
      breadcrumb={[{ label: "Meus anúncios", href: "/painel/anuncios" }, { label: `#${p.code}` }]}
      title={
        <span className="flex flex-wrap items-center gap-3">
          {p.title} <StatusBadge status={p.status} />
        </span>
      }
      actions={
        p.status === "publicado" ? (
          <ButtonLink href={propertyHref(p)} variant="outline" target="_blank">
            Ver no portal
          </ButtonLink>
        ) : undefined
      }
    />
  );

  if (p.status === "vendido" || p.status === "suspenso") {
    return (
      <>
        {header}
        <p className="card p-6 text-sm">
          {p.status === "vendido" ? "Este anúncio foi encerrado como negociado." : "Este anúncio foi suspenso pela moderação."} Ele não pode
          mais ser editado.
        </p>
      </>
    );
  }

  const opts = await loadWizardOptions(broker.id);
  const initial: WizardValues = {
    id: p.id,
    status: p.status,
    purpose: p.purpose,
    type: p.type,
    title: p.title,
    description: p.description ?? "",
    usefulArea: str(p.usefulArea),
    totalArea: str(p.totalArea),
    bedrooms: str(p.bedrooms),
    suites: str(p.suites),
    bathrooms: str(p.bathrooms),
    parking: str(p.parking),
    floor: str(p.floor),
    yearBuilt: str(p.yearBuilt),
    price: p.price > 0 ? String(p.price) : "",
    condoFee: str(p.condoFee),
    iptu: str(p.iptu),
    acceptsFinancing: p.acceptsFinancing,
    acceptsExchange: p.acceptsExchange,
    isLaunch: p.isLaunch,
    featured: p.featured,
    cep: p.cep ?? "",
    street: p.street ?? "",
    number: p.number ?? "",
    regionId: str(p.regionId),
    showExactAddress: p.showExactAddress,
    videoUrl: p.videoUrl ?? "",
    tourUrl: p.tourUrl ?? "",
    amenities: data.amenities,
    photos: data.photos.map((ph, i) => ({ key: `${i}-${ph.url}`, mediaId: ph.mediaId, url: ph.url, width: ph.width, height: ph.height, alt: ph.alt })),
  };

  return (
    <>
      {header}
      {sp.salvo && (
        <p role="status" className="mb-6 rounded-[var(--radius-card)] bg-success-bg p-4 text-sm text-success">
          {sp.salvo === "enviado" ? "Anúncio enviado para análise. Você será avisado quando for aprovado." : "Rascunho salvo."}
        </p>
      )}
      {(p.status === "correcao" || p.status === "recusado") && p.rejectionReason && (
        <div className="mb-6 rounded-[var(--radius-card)] border border-danger/30 bg-danger-bg p-4 text-sm">
          <b>{p.status === "correcao" ? "Correção solicitada pela moderação:" : "Anúncio recusado:"}</b> {p.rejectionReason}
        </div>
      )}
      <ListingWizard initial={initial} regions={opts.regions} amenities={opts.amenities} />
    </>
  );
}
