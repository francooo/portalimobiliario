import "server-only";
import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";

export type RegionOption = { id: number; label: string; neighborhood: string; city: string; uf: string };

export async function getRegionOptions(): Promise<RegionOption[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("regions");
  const rows = await db
    .select()
    .from(schema.regions)
    .orderBy(asc(schema.regions.city), asc(schema.regions.neighborhood));
  return rows.map((r) => ({
    id: r.id,
    neighborhood: r.neighborhood,
    city: r.city,
    uf: r.uf,
    label: `${r.neighborhood}, ${r.city} - ${r.uf}`,
  }));
}
