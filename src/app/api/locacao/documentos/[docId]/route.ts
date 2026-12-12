import { auth } from "@/auth";
import { getDocumentForViewer } from "@/server/account";

/**
 * Documento de locação: só o candidato e o corretor do imóvel (após o envio)
 * podem abrir. Nunca fica em cache compartilhado.
 */
export async function GET(_: Request, ctx: RouteContext<"/api/locacao/documentos/[docId]">) {
  const { docId } = await ctx.params;
  const session = await auth();
  const id = Number(docId);
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (!session?.user) return new Response("Não autorizado", { status: 401, headers });
  if (!Number.isInteger(id) || id <= 0) return new Response("Não encontrado", { status: 404, headers });

  const doc = await getDocumentForViewer(id, session.user.id);
  if (!doc) return new Response("Não encontrado", { status: 404, headers });

  const name = encodeURIComponent(doc.fileName ?? "documento");
  return new Response(new Uint8Array(doc.data), {
    headers: {
      ...headers,
      "Content-Type": doc.mime,
      "Content-Length": String(doc.data.length),
      "Content-Disposition": `inline; filename*=UTF-8''${name}`,
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      "Referrer-Policy": "no-referrer",
    },
  });
}
