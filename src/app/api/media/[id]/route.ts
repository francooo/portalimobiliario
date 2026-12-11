import { getPublicMedia } from "@/server/media";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Serve mídia pública do banco. O conteúdo de um id nunca muda,
 * então o cache é longo e imutável (CDN da Vercel e navegador).
 */
export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Não encontrado", { status: 404 });

  const row = await getPublicMedia(id);
  if (!row) return new Response("Não encontrado", { status: 404 });

  const etag = `"${row.sha256}"`;
  const headers = {
    "Content-Type": row.mime,
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(new Uint8Array(row.data), { headers });
}
