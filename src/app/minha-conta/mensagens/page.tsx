import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { ButtonLink } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { Avatar, Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { timeAgo } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { cn, formatBRL, formatDateTime } from "@/lib/utils";
import { getConversation, getConversations, markConversationRead } from "@/server/account";
import { replyMessageAction } from "@/server/account-actions";

export const metadata: Metadata = { title: "Mensagens" };

export default async function Page({ searchParams }: PageProps<"/minha-conta/mensagens">) {
  const user = await requireUser();
  const sp = await searchParams;
  const { items: list, now } = await getConversations(user);
  const wanted = typeof sp.c === "string" && /^[0-9a-f-]{36}$/i.test(sp.c) ? sp.c : null;
  const selectedId = wanted ?? list[0]?.id ?? null;
  const conv = selectedId ? await getConversation(user, selectedId) : null;
  if (conv) await markConversationRead(conv.lead.id);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Mensagens" }]}
        title="Mensagens"
        subtitle="Converse com os corretores dos imóveis que você contatou."
      />
      {list.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Nenhuma conversa" action={<ButtonLink href="/busca">Encontrar imóveis</ButtonLink>}>
          Quando você usar “Fale com o corretor” em um anúncio, a conversa aparece aqui.
        </EmptyState>
      ) : (
        <Card className="grid min-h-[560px] overflow-hidden lg:grid-cols-[340px_1fr]">
          <ul className={cn("divide-y divide-line border-line lg:border-r", wanted && "hidden lg:block")} aria-label="Conversas">
            {list.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/minha-conta/mensagens?c=${c.id}`}
                  aria-current={c.id === selectedId ? "true" : undefined}
                  className={cn("flex gap-3 px-4 py-3.5 hover:bg-paper", c.id === selectedId && "bg-cream")}
                >
                  <Avatar name={c.broker} src={c.broker_avatar} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{c.broker}</span>
                      <span className="shrink-0 text-xs text-muted">{timeAgo(c.at, now)}</span>
                    </span>
                    <span className="block truncate text-xs text-muted">{c.title ?? "Contato geral"}</span>
                    <span className={cn("mt-0.5 block truncate text-sm", c.unread ? "font-semibold" : "text-muted")}>
                      {c.last_from_broker === false && "Você: "}
                      {c.last_body ?? "—"}
                    </span>
                  </span>
                  {c.unread > 0 && (
                    <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-amber text-[11px] font-bold" aria-label={`${c.unread} não lidas`}>
                      {c.unread}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {conv ? (
            <section className={cn("flex min-w-0 flex-col", !wanted && "hidden lg:flex")} aria-label={`Conversa com ${conv.broker.name}`}>
              <header className="flex items-center gap-3 border-b border-line px-5 py-4">
                <Link href="/minha-conta/mensagens" className="grid size-9 place-items-center rounded-full hover:bg-paper lg:hidden" aria-label="Voltar às conversas">
                  <ArrowLeft className="size-5" />
                </Link>
                <Avatar name={conv.broker.name} src={conv.broker.avatar} size={40} />
                <div className="min-w-0 flex-1">
                  <Link href={`/corretores/${conv.broker.slug}`} className="font-semibold hover:underline">{conv.broker.name}</Link>
                  {conv.property && (
                    <p className="truncate text-xs text-muted">
                      <Link href={propertyHref(conv.property)} className="hover:underline">#{conv.property.code} {conv.property.title}</Link> · {formatBRL(conv.property.price)}
                      {conv.property.purpose === "aluguel" && "/mês"}
                    </p>
                  )}
                </div>
              </header>
              <ol className="flex-1 space-y-3 overflow-y-auto bg-paper/60 px-5 py-5">
                {conv.messages.map((m) => (
                  <li key={m.id} className={cn("flex", m.fromBroker ? "justify-start" : "justify-end")}>
                    <div className={cn("max-w-[78%] rounded-2xl px-4 py-2.5 text-sm", m.fromBroker ? "rounded-bl-sm bg-white shadow-sm" : "rounded-br-sm bg-cream")}>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                      <p className="mt-1 text-right text-[11px] text-muted">{formatDateTime(m.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <StateForm action={replyMessageAction} className="space-y-2 border-t border-line p-4">
                <input type="hidden" name="leadId" value={conv.lead.id} />
                <label htmlFor="reply" className="sr-only">Sua mensagem</label>
                <Textarea id="reply" name="body" required maxLength={2000} placeholder={`Escreva para ${conv.broker.name}…`} className="min-h-20" />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted">O corretor recebe um aviso no painel e por e-mail.</p>
                  <SubmitButton>Enviar</SubmitButton>
                </div>
              </StateForm>
            </section>
          ) : (
            <div className="hidden place-items-center p-10 text-sm text-muted lg:grid">Escolha uma conversa.</div>
          )}
        </Card>
      )}
    </>
  );
}
