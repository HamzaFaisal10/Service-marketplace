import { NextResponse } from "next/server";
import { db } from "@/db";
import { seed } from "@/db/seed";
import { autoReleaseDue } from "@/lib/jobs";

export const maxDuration = 300;

/**
 * Daily job (vercel.json). Releases held payments that passed the auto-release window,
 * then resets the showcase data so every visitor starts from the same realistic state.
 * Set RESEED_DAILY=false to keep data between days.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const released = await autoReleaseDue();
  if (process.env.RESEED_DAILY === "false") return NextResponse.json({ released });
  const result = await seed(db);
  return NextResponse.json({ released, reseeded: result });
}
