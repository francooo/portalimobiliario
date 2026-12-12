import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import { savedHref } from "@/lib/saved-search";

/** "Ver N imóveis": marca a busca como vista (zera "novos desde a última visita") e abre a busca. */
export async function GET(req: Request, ctx: RouteContext<"/minha-conta/buscas-salvas/[id]/ver">) {
  const { id } = await ctx.params;
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL(`/entrar?next=${encodeURIComponent(`/minha-conta/buscas-salvas/${id}/ver`)}`, req.url));
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(new URL("/minha-conta/buscas-salvas", req.url));
  const [q] = await db
    .update(s.savedSearches)
    .set({ lastSeenAt: new Date(), updatedAt: sql`${s.savedSearches.updatedAt}` }) // não conta como edição
    .where(and(eq(s.savedSearches.id, id), eq(s.savedSearches.userId, session.user.id)))
    .returning({ filters: s.savedSearches.filters });
  if (!q) return NextResponse.redirect(new URL("/minha-conta/buscas-salvas", req.url));
  return NextResponse.redirect(new URL(savedHref(q.filters), req.url));
}
