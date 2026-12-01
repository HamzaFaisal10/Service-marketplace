import { NextResponse } from "next/server";
import { and, asc, eq, gt, isNull, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, id) });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let allowed = user.role === "admin" || job.customerId === user.id || job.providerId === user.id;
  if (!allowed && user.role === "provider")
    allowed = !!(await db.query.jobInvites.findFirst({ where: and(eq(schema.jobInvites.jobId, id), eq(schema.jobInvites.providerId, user.id)) }));
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const since = new URL(req.url).searchParams.get("since");
  const rows = await db
    .select({ id: schema.messages.id, senderId: schema.messages.senderId, body: schema.messages.body, imageUrl: schema.messages.imageUrl, system: schema.messages.system, createdAt: schema.messages.createdAt, readAt: schema.messages.readAt })
    .from(schema.messages)
    .where(since ? and(eq(schema.messages.jobId, id), gt(schema.messages.createdAt, new Date(since))) : eq(schema.messages.jobId, id))
    .orderBy(asc(schema.messages.createdAt));
  if (user.role !== "admin")
    await db.update(schema.messages).set({ readAt: new Date() }).where(and(eq(schema.messages.jobId, id), ne(schema.messages.senderId, user.id), isNull(schema.messages.readAt)));
  return NextResponse.json({ messages: rows, status: job.status });
}
