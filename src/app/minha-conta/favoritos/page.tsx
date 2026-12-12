import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { PropertyCard } from "@/components/portal/property-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/session";
import { getFavoriteCards } from "@/server/account";

export const metadata: Metadata = { title: "Favoritos" };

export default async function Page() {
  const user = await requireUser();
  const items = await getFavoriteCards(user.id);
  const available = items.filter((p) => p.available);
  const gone = items.filter((p) => !p.available);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Favoritos" }]}
        title="Favoritos"
        subtitle={items.length ? `${items.length} ${items.length === 1 ? "imóvel salvo" : "imóveis salvos"}. Toque no coração para remover.` : "Os imóveis que você marcar com o coração ficam aqui."}
      />
      {items.length === 0 ? (
        <EmptyState icon={Heart} title="Nenhum favorito ainda" action={<ButtonLink href="/busca">Explorar imóveis</ButtonLink>}>
          Marque o coração nos anúncios para comparar e voltar a eles depois.
        </EmptyState>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
            {available.map((p) => (
              <PropertyCard key={p.id} p={p} favorited />
            ))}
          </div>
          {gone.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-bold">Não estão mais disponíveis</h2>
              <p className="mt-1 text-sm text-muted">Foram vendidos, alugados ou saíram do ar. Você pode removê-los da lista.</p>
              <div className="mt-4 grid gap-6 opacity-70 sm:grid-cols-2 2xl:grid-cols-3">
                {gone.map((p) => (
                  <div key={p.id} className="relative">
                    <Badge tone="neutral" pill className="absolute top-3 left-3 z-10">Indisponível</Badge>
                    <PropertyCard p={p} favorited />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
