import "server-only";
import { createHash } from "node:crypto";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";

/**
 * Arquivos guardados no Postgres (Neon), em bytea.
 * Fotos são comprimidas no navegador (WebP, até 1920px) antes do envio.
 */
export const IMAGE_MIMES = ["image/webp", "image/jpeg", "image/png"] as const;
export const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024;
export const UPLOADS_PER_HOUR = 200;

export const mediaUrl = (id: string) => `/api/media/${id}`;

/** Confere a assinatura real do arquivo (não confia no Content-Type enviado). */
export function sniffImage(buf: Buffer): (typeof IMAGE_MIMES)[number] | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function uploadsInLastHour(ownerId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(s.media)
    .where(and(eq(s.media.ownerId, ownerId), gt(s.media.createdAt, new Date(Date.now() - 3600_000))));
  return r?.n ?? 0;
}

export async function saveMedia(input: {
  ownerId: string;
  kind: "foto" | "logo" | "avatar" | "documento";
  visibility?: "public" | "private";
  mime: string;
  data: Buffer;
  width?: number | null;
  height?: number | null;
  fileName?: string | null;
}) {
  const sha256 = createHash("sha256").update(input.data).digest("hex");
  const [row] = await db
    .insert(s.media)
    .values({
      ownerId: input.ownerId,
      kind: input.kind,
      visibility: input.visibility ?? "public",
      mime: input.mime,
      size: input.data.length,
      width: input.width ?? null,
      height: input.height ?? null,
      sha256,
      fileName: input.fileName ?? null,
      data: input.data,
    })
    .returning({ id: s.media.id });
  return { id: row!.id, url: mediaUrl(row!.id), sha256 };
}

/** Metadados de mídias de um dono (sem os bytes), para validar ids recebidos em formulários. */
export async function ownedMedia(ownerId: string, ids: string[]) {
  if (!ids.length) return [];
  return db
    .select({ id: s.media.id, width: s.media.width, height: s.media.height, kind: s.media.kind })
    .from(s.media)
    .where(and(eq(s.media.ownerId, ownerId), inArray(s.media.id, ids)));
}

export async function getPublicMedia(id: string) {
  const [row] = await db
    .select({ mime: s.media.mime, data: s.media.data, sha256: s.media.sha256 })
    .from(s.media)
    .where(and(eq(s.media.id, id), eq(s.media.visibility, "public")))
    .limit(1);
  return row ?? null;
}
