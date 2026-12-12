import { auth } from "@/auth";
import { MOD_TABS, getModerationQueue, type ModTab } from "@/server/admin";
import { formatDateTime } from "@/lib/utils";

const cell = (v: unknown) => {
  let t = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};

/** Exporta a aba atual da moderação em CSV (sem contatos pessoais). */
export async function GET(req: Request) {
  const user = (await auth())?.user;
  if (user?.role !== "admin") return new Response("Não autorizado", { status: 401 });
  const aba = new URL(req.url).searchParams.get("aba");
  const tab = (MOD_TABS.find((t) => t.key === aba)?.key ?? "pendentes") as ModTab;
  const data = await getModerationQueue({ tab, page: 1, perPage: 5000 });
  const header = ["Código", "Título", "Corretor", "CRECI", "Situação do CRECI", "Preço", "Bairro", "Cidade", "UF", "Status", "Qualidade", "Enviado em", "Denúncias abertas"];
  const lines = data.items.map((r) =>
    [r.code, r.title, r.brokerName, `${r.creci}-${r.creciUf}`, r.creciStatus, r.price, r.neighborhood, r.city, r.uf, r.status, `${r.qualityPct}%`, r.submittedAt ? formatDateTime(r.submittedAt) : "", r.reports]
      .map(cell)
      .join(";"),
  );
  return new Response("﻿" + [header.map(cell).join(";"), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="moderacao-${tab}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
