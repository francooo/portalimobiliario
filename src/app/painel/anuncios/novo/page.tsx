import Link from "next/link";
import { ListingWizard, type WizardValues } from "@/components/broker/listing-wizard";
import { loadWizardOptions } from "@/components/broker/wizard-options";
import { PageHeader } from "@/components/ui/misc";
import { requireBroker } from "@/lib/session";

export const metadata = { title: "Novo anúncio" };

export default async function Page() {
  const { broker } = await requireBroker();
  const opts = await loadWizardOptions(broker.id);
  const firstMine = opts.regions.find((r) => r.mine);

  const initial: WizardValues = {
    id: null,
    status: null,
    purpose: "venda",
    type: "apartamento",
    title: "",
    description: "",
    usefulArea: "",
    totalArea: "",
    bedrooms: "",
    suites: "",
    bathrooms: "",
    parking: "",
    floor: "",
    yearBuilt: "",
    price: "",
    condoFee: "",
    iptu: "",
    acceptsFinancing: false,
    acceptsExchange: false,
    isLaunch: false,
    featured: false,
    cep: "",
    street: "",
    number: "",
    regionId: firstMine ? String(firstMine.id) : "",
    showExactAddress: false,
    videoUrl: "",
    tourUrl: "",
    amenities: [],
    photos: [],
  };

  return (
    <>
      <PageHeader breadcrumb={[{ label: "Meus anúncios", href: "/painel/anuncios" }, { label: "Novo anúncio" }]} title="Cadastrar novo imóvel" />
      {broker.creciStatus !== "validado" && (
        <p className="mb-6 rounded-[var(--radius-card)] border border-hairline bg-cream p-4 text-sm">
          Seu CRECI ainda está em validação. Você pode preparar e enviar o anúncio; ele só é publicado depois que o CRECI for validado.
        </p>
      )}
      {opts.mineCount === 0 && (
        <p className="mb-6 rounded-[var(--radius-card)] border border-hairline bg-cream p-4 text-sm">
          Cadastre ao menos uma região em <Link href="/painel/regioes" className="font-semibold underline">Regiões atendidas</Link> para poder
          enviar anúncios.
        </p>
      )}
      <ListingWizard initial={initial} regions={opts.regions} amenities={opts.amenities} />
    </>
  );
}
