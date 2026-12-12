import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import { DOC_MIMES, isRentalDocKind, MAX_DOC_BYTES, RENTAL_DOCUMENTS } from "@/lib/rental";
import { getMyApplication } from "@/server/account";
import { saveMedia, sniffImage, UPLOADS_PER_HOUR, uploadsInLastHour } from "@/server/media";
import { notify } from "@/server/notify";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sniffDoc(buf: Buffer): (typeof DOC_MIMES)[number] | null {
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  const img = sniffImage(buf);
  return img === "image/jpeg" || img === "image/png" ? img : null;
}

/** Envio de um documento da candidatura (privado: nunca vira URL pública). */
export async function POST(req: Request, ctx: RouteContext<"/api/locacao/[id]/documentos">) {
  const { id } = await ctx.params;
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Faça login para enviar arquivos." }, { status: 401 });
  if (!UUID.test(id)) return NextResponse.json({ error: "Candidatura não encontrada." }, { status: 404 });
  const app = await getMyApplication(session.user.id, id);
  if (!app) return NextResponse.json({ error: "Candidatura não encontrada." }, { status: 404 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
  }
  const kind = form.get("kind");
  if (!isRentalDocKind(kind)) return NextResponse.json({ error: "Tipo de documento inválido." }, { status: 400 });
  const current = app.docs.find((d) => d.kind === kind);

  // rascunho: qualquer documento; em análise: só o que o anunciante pediu de novo
  const canUpload = app.app.status === "rascunho" || (app.app.status === "em_analise" && current?.status === "recusado");
  if (!canUpload) return NextResponse.json({ error: "Este documento não pode mais ser alterado." }, { status: 409 });

  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Arquivo ausente." }, { status: 400 });
  if (file.size > MAX_DOC_BYTES) return NextResponse.json({ error: "Arquivo acima de 4 MB." }, { status: 413 });
  if ((await uploadsInLastHour(session.user.id)) >= UPLOADS_PER_HOUR) {
    return NextResponse.json({ error: "Limite de envios por hora atingido. Tente mais tarde." }, { status: 429 });
  }
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniffDoc(data);
  if (!mime) return NextResponse.json({ error: "Formato não suportado. Use PDF, JPG ou PNG." }, { status: 415 });

  const fileName = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "documento";
  const saved = await saveMedia({ ownerId: session.user.id, kind: "documento", visibility: "private", mime, data, fileName });

  const [old] = await db
    .select({ mediaId: s.rentalDocuments.mediaId })
    .from(s.rentalDocuments)
    .where(and(eq(s.rentalDocuments.applicationId, id), eq(s.rentalDocuments.kind, kind)))
    .limit(1);
  const values = { mediaId: saved.id, fileName, status: "recebido" as const, note: null, uploadedAt: new Date() };
  await db
    .insert(s.rentalDocuments)
    .values({ applicationId: id, kind, ...values })
    .onConflictDoUpdate({ target: [s.rentalDocuments.applicationId, s.rentalDocuments.kind], set: values });
  if (old?.mediaId) await db.delete(s.media).where(eq(s.media.id, old.mediaId));
  await db.update(s.rentalApplications).set({ documentsPurgedAt: null }).where(eq(s.rentalApplications.id, id));

  if (app.app.status === "em_analise") {
    const label = RENTAL_DOCUMENTS.find((d) => d.kind === kind)!.label;
    await notify(app.broker.userId, "Documento reenviado", `${app.app.fullName} enviou um novo arquivo: ${label}.`, `/painel/candidaturas/${id}`);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
