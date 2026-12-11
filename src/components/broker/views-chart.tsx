"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDay } from "@/lib/dates";

type Point = { day: string; views: number };

const short = (key: string) => fmtDay(key, { day: "numeric", month: "short" }).replace(".", "");

/** Tela 08 — visualizações diárias dos últimos 30 dias (uma série, sem legenda). */
export function ViewsChart({ data }: { data: Point[] }) {
  return (
    <figure>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5B301" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#F5B301" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#EFE8D8" vertical={false} />
            <XAxis
              dataKey="day"
              tickFormatter={short}
              interval={4}
              tick={{ fill: "#6B6B6B", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#E8DFCC" }}
            />
            <YAxis allowDecimals={false} tick={{ fill: "#6B6B6B", fontSize: 12 }} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{ stroke: "#262626", strokeOpacity: 0.25, strokeWidth: 1 }}
              content={({ active, payload }) => {
                const p = active ? (payload?.[0]?.payload as Point | undefined) : undefined;
                if (!p) return null;
                return (
                  <div className="rounded-lg border border-hairline bg-white px-3 py-2 text-sm shadow-[var(--shadow-pop)]">
                    <p className="text-muted">{fmtDay(p.day, { weekday: "short", day: "numeric", month: "short" })}</p>
                    <p className="font-semibold text-ink">{p.views.toLocaleString("pt-BR")} visualizações</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="views"
              stroke="#B57F00"
              strokeWidth={2}
              fill="url(#viewsFill)"
              activeDot={{ r: 5, fill: "#F5B301", stroke: "#fff", strokeWidth: 2 }}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Ver dados em tabela</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-medium">Dia</th>
              <th className="py-1 text-right font-medium">Visualizações</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.day} className="border-t border-line">
                <td className="py-1">{short(p.day)}</td>
                <td className="py-1 text-right tabular-nums">{p.views.toLocaleString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
