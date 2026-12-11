import "server-only";
import { getBrokerRegionIds } from "@/server/broker";
import { getAmenityOptions } from "@/server/properties";
import { getRegionOptions } from "@/server/regions";
import type { WizardRegion } from "./listing-wizard";

export async function loadWizardOptions(brokerId: string) {
  const [regions, mine, amenities] = await Promise.all([getRegionOptions(), getBrokerRegionIds(brokerId), getAmenityOptions()]);
  const set = new Set(mine);
  const wizardRegions: WizardRegion[] = regions.map((r) => ({ id: r.id, label: r.label, mine: set.has(r.id) }));
  return { regions: wizardRegions, amenities, mineCount: mine.length };
}
