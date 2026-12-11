import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { MAX_IMAGE_BYTES, UPLOADS_PER_HOUR, saveMedia, sniffImage, uploadsInLastHour } from "@/server/media";

const KINDS = { foto: ["corretor", "admin"], logo: ["corretor", "admin"], avatar: ["interessado", "corretor", "admin"] } as const;

/** Envio de uma imagem por requisição (fica abaixo do limite de corpo da Vercel). */
export async function POST(req: Request) {
  const session = await auth();
  const user = session?.user;
  if (!user) return NextResponse.json({ error: "Faça login para enviar arquivos." }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
  }
  const kind = String(form.get("kind") ?? "foto") as keyof typeof KINDS;
  const allowed = KINDS[kind] as readonly string[] | undefined;
  if (!allowed || !allowed.includes(user.role)) return NextResponse.json({ error: "Envio não permitido." }, { status: 403 });

  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Arquivo ausente." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Imagem acima de 2,5 MB." }, { status: 413 });

  if ((await uploadsInLastHour(user.id)) >= UPLOADS_PER_HOUR) {
    return NextResponse.json({ error: "Limite de envios por hora atingido. Tente mais tarde." }, { status: 429 });
  }

  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(data);
  if (!mime) return NextResponse.json({ error: "Formato não suportado. Use JPG, PNG ou WebP." }, { status: 415 });

  const dim = (v: FormDataEntryValue | null) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 && n < 20000 ? n : null;
  };
  const saved = await saveMedia({
    ownerId: user.id,
    kind,
    mime,
    data,
    width: dim(form.get("width")),
    height: dim(form.get("height")),
    fileName: file.name.slice(0, 200),
  });
  return NextResponse.json({ id: saved.id, url: saved.url }, { status: 201 });
}
