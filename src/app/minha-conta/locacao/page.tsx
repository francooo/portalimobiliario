import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/session";
import { formatBRL, formatDate } from "@/lib/utils";
import { getMyApplications } from "@/server/account";

export const metadata: Metadata = { title: "Minha locação" };

export default async function Page() {
  const user = await requireUser();
  const apps = await getMyApplications(user.id);
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Minha locação" }]}
        title="Minha locação"
        subtitle="Suas candidaturas e propostas de aluguel."
      />
      {apps.length === 0 ? (
        <EmptyState icon={KeyRound} title="Nenhuma candidatura" action={<ButtonLink href="/alugar">Ver imóveis para alugar</ButtonLink>}>
          No anúncio de aluguel, toque em “Quero alugar” para enviar seus dados, documentos e proposta em um só lugar.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {apps.map((a) => (
            <li key={a.app.id}>
              <Card className="p-0">
                <Link href={`/minha-conta/locacao/${a.app.id}`} className="flex flex-col gap-4 p-5 hover:bg-paper/60 sm:flex-row sm:items-center">
                  <span className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-paper sm:w-36">
                    {a.cover && <Image src={a.cover} alt={a.property.title} fill sizes="144px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{a.property.title}</span>
                    <span className="block text-sm text-muted">
                      {a.property.neighborhood}, {a.property.city} · Código AF-{a.property.code}
                    </span>
                    <span className="mt-1 block text-sm">
                      {formatBRL(a.property.price)}/mês
                      {a.app.proposedRent ? ` · sua proposta: ${formatBRL(a.app.proposedRent)}` : ""}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {a.app.status === "rascunho" ? `Etapa ${a.app.step} de 3 · atualizada em ${formatDate(a.app.updatedAt)}` : a.app.submittedAt ? `Enviada em ${formatDate(a.app.submittedAt)}` : ""}
                    </span>
                  </span>
                  <StatusBadge status={`app_${a.app.status}`} />
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
