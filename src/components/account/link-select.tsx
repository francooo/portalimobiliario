"use client";

import { useRouter } from "next/navigation";

/** Select que navega para o link da opção escolhida (ordenação, filtros). */
export function LinkSelect({ label, value, options }: { label: string; value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => {
        const o = options.find((x) => x.value === e.target.value);
        if (o) router.push(o.href);
      }}
      className="h-11 rounded-lg border border-line bg-white px-3 pr-8 text-sm focus:border-amber focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
