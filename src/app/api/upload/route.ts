import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";

const MAX = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/**
 * Stores an uploaded photo or document. Uses Vercel Blob when a store is connected,
 * otherwise returns a data URL that is saved with the record in Postgres.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "uploads").replace(/[^a-z-]/g, "");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: "Use a JPG, PNG, WebP or PDF" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Files must be under 4 MB" }, { status: 400 });

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-");
    const blob = await put(`${folder}/${user.id}/${Date.now()}-${safe}`, file, { access: "public", addRandomSuffix: true });
    return NextResponse.json({ url: blob.url, name: file.name, sizeKb: Math.round(file.size / 1024) });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  return NextResponse.json({ url: `data:${file.type};base64,${buf.toString("base64")}`, name: file.name, sizeKb: Math.round(file.size / 1024) });
}
