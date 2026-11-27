import "server-only";
import { db, schema } from "@/db";

export type Settings = {
  commission: { basic: number; pro: number };
  serviceFee: number;
  depositPct: number;
  autoReleaseHours: number;
  proPlanPrice: number;
  referralCredit: number;
};

const DEFAULTS: Settings = {
  commission: { basic: 0.15, pro: 0.1 },
  serviceFee: 350,
  depositPct: 0.3,
  autoReleaseHours: 72,
  proPlanPrice: 2900,
  referralCredit: 1000,
};

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(schema.settings);
  const out = { ...DEFAULTS } as Record<string, unknown>;
  for (const r of rows) out[r.key] = r.value;
  return out as Settings;
}
