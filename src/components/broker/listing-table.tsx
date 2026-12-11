import Image from "next/image";
import Link from "next/link";
import { ExternalLink, MoreHorizontal, Pencil } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { propertyHref } from "@/lib/catalog";
import { formatBRL, formatNumber } from "@/lib/utils";
import type { MyListing } from "@/server/broker";
import { listingAction } from "@/server/broker-actions";
import { ConfirmSubmit } from "./confirm-submit";

function RowActions({ p }: { p: MyListing }) {
  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-paper";
  return (
    <details className="relative">
      <summary
        className="grid size-9 cursor-pointer list-none place-items-center rounded-lg hover:bg-paper [&::-webkit-details-marker]:hidden"
        aria-label={`Ações de ${p.title}`}
      >
        <MoreHorizontal className="size-5" />
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-56 rounded-xl border border-line bg-white p-1.5 shadow-[var(--shadow-pop)]">
        {p.status !== "vendido" && p.status !== "suspenso" && (
          <Link href={`/painel/anuncios/${p.id}`} className={item}>
            <Pencil className="size-4" /> Editar
          </Link>
        )}
        {p.status === "publicado" && (
          <Link href={propertyHref(p)} className={item} target="_blank">
            <ExternalLink className="size-4" /> Ver no portal
          </Link>
        )}
        {p.status === "publicado" && (
          <form action={listingAction}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="op" value="vendido" />
            <ConfirmSubmit className={item} message="Marcar como negociado? O anúncio sai do ar.">
              Marcar como {p.purpose === "aluguel" ? "alugado" : "vendido"}
            </ConfirmSubmit>
          </form>
        )}
        {p.status === "rascunho" && (
          <form action={listingAction}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="op" value="excluir" />
            <ConfirmSubmit className={`${item} text-danger`} message="Excluir este rascunho e as fotos dele? Não dá para desfazer.">
              Excluir rascunho
            </ConfirmSubmit>
          </form>
        )}
      </div>
    </details>
  );
}

export function ListingTable({ items }: { items: MyListing[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="bg-paper text-muted">
            <th className="rounded-l-lg px-3 py-2.5 font-semibold">Imóvel</th>
            <th className="px-3 py-2.5 font-semibold">Preço</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-3 py-2.5 text-right font-semibold">Visualizações</th>
            <th className="px-3 py-2.5 text-right font-semibold">Contatos</th>
            <th className="rounded-r-lg px-3 py-2.5 text-right font-semibold">Ações</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} className="border-b border-line last:border-0">
              <td className="px-3 py-3">
                <Link href={`/painel/anuncios/${p.id}`} className="flex items-center gap-3">
                  <span className="relative block h-12 w-[72px] shrink-0 overflow-hidden rounded-lg bg-paper">
                    {p.cover && <Image src={p.cover} alt="" fill sizes="72px" className="object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{p.title}</span>
                    <span className="block truncate text-muted">
                      #{p.code} · {p.neighborhood} - {p.city}/{p.uf}
                    </span>
                    {(p.status === "correcao" || p.status === "recusado") && p.rejectionReason && (
                      <span className="block truncate text-xs text-danger">Motivo: {p.rejectionReason}</span>
                    )}
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3 whitespace-nowrap">{p.price > 0 ? formatBRL(p.price) : "—"}</td>
              <td className="px-3 py-3">
                <StatusBadge status={p.status} />
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(p.views)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(p.contacts)}</td>
              <td className="px-3 py-3">
                <div className="flex justify-end">
                  <RowActions p={p} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
