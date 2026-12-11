import { desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import { formatDateTime } from "@/lib/utils";

/** Evita injeção de fórmula ao abrir no Excel e escapa aspas. */
const cell = (v: unknown) => {
  let t = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};

/** "Exportar lista" (tela 13): CSV com os leads do próprio corretor. */
export async function GET() {
  const user = (await auth())?.user;
  if (!user || (user.role !== "corretor" && user.role !== "admin")) return new Response("Não autorizado", { status: 401 });
  const [broker] = await db.select({ id: s.brokers.id }).from(s.brokers).where(eq(s.brokers.userId, user.id)).limit(1);
  if (!broker) return new Response("Não autorizado", { status: 403 });

  const rows = await db
    .select({
      name: s.leads.name,
      email: s.leads.email,
      phone: s.leads.phone,
      status: s.leads.status,
      source: s.leads.source,
      nextAction: s.leads.nextAction,
      createdAt: s.leads.createdAt,
      lastMessageAt: s.leads.lastMessageAt,
      code: s.properties.code,
      title: s.properties.title,
    })
    .from(s.leads)
    .leftJoin(s.properties, eq(s.properties.id, s.leads.propertyId))
    .where(eq(s.leads.brokerId, broker.id))
    .orderBy(desc(s.leads.createdAt));

  const header = ["Nome", "E-mail", "Telefone", "Status", "Origem", "Próxima ação", "Código do imóvel", "Imóvel", "Criado em", "Última mensagem"];
  const lines = rows.map((r) =>
    [r.name, r.email, r.phone, r.status, r.source, r.nextAction, r.code, r.title, formatDateTime(r.createdAt), formatDateTime(r.lastMessageAt)]
      .map(cell)
      .join(";"),
  );
  const csv = "﻿" + [header.map(cell).join(";"), ...lines].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leads.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
