import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";

/** Serves a verification document to admins and the pro who uploaded it. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const doc = await db.query.verificationDocs.findFirst({ where: eq(schema.verificationDocs.id, id) });
  if (!doc || !user || (user.role !== "admin" && user.id !== doc.providerId)) return new Response("Not found", { status: 404 });
  if (doc.url.startsWith("data:")) {
    const [meta, b64] = doc.url.split(",");
    const type = meta!.slice(5).split(";")[0]!;
    return new Response(Buffer.from(b64!, "base64"), { headers: { "content-type": type, "cache-control": "private, max-age=300" } });
  }
  if (doc.url.startsWith("http")) return Response.redirect(doc.url, 302);

  // Documents created with the seed data are rendered as scans on the fly.
  const pro = await db.query.providers.findFirst({ where: eq(schema.providers.userId, doc.providerId) });
  const owner = await db.query.users.findFirst({ where: eq(schema.users.id, doc.providerId) });
  const name = owner?.name ?? "";
  const biz = pro?.businessName ?? "";
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const year = new Date().getFullYear();
  let svg: string;
  if (doc.type === "id") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 540"><rect width="860" height="540" rx="28" fill="#E9F0EC"/><rect width="860" height="90" rx="28" fill="#1E5A8C"/><rect y="60" width="860" height="30" fill="#1E5A8C"/>
<text x="40" y="58" font-family="Arial" font-size="30" font-weight="700" fill="#fff">DRIVING LICENCE</text><text x="680" y="58" font-family="Arial" font-size="26" fill="#fff">UK</text>
<rect x="40" y="130" width="220" height="280" rx="12" fill="#C9D6CF"/><circle cx="150" cy="230" r="58" fill="#9FB3A9"/><rect x="80" y="300" width="140" height="90" rx="45" fill="#9FB3A9"/>
<g font-family="Arial" fill="#10201A"><text x="300" y="160" font-size="20" fill="#4A5B54">1. Surname</text><text x="300" y="192" font-size="30" font-weight="700">${esc(name.split(" ").slice(-1)[0]!.toUpperCase())}</text>
<text x="300" y="236" font-size="20" fill="#4A5B54">2. Given names</text><text x="300" y="268" font-size="30" font-weight="700">${esc(name.split(" ")[0]!.toUpperCase())}</text>
<text x="300" y="312" font-size="20" fill="#4A5B54">4b. Expiry</text><text x="300" y="344" font-size="26">${String(3 + (name.length % 9)).padStart(2, "0")}.0${1 + (name.length % 8)}.${year + 4}</text>
<text x="300" y="388" font-size="20" fill="#4A5B54">8. Address</text><text x="300" y="420" font-size="22">${esc(pro?.area ?? "")}, ${esc(pro?.basePostcode ?? "")}</text></g>
<text x="40" y="490" font-family="Courier New" font-size="22" fill="#4A5B54">${esc(name.toUpperCase().replace(/\s/g, "").slice(0, 5).padEnd(5, "9"))}${700000 + name.length * 1371}XX9AB</text></svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 860"><rect width="620" height="860" fill="#fff"/><rect x="40" y="40" width="160" height="16" fill="#0B6E4F"/>
<g font-family="Arial" fill="#10201A"><text x="40" y="110" font-size="28" font-weight="700">${doc.type === "insurance" ? "Certificate of Insurance" : esc(pro?.accreditation ?? "Trade certificate")}</text>
<text x="40" y="150" font-size="16" fill="#4A5B54">${doc.type === "insurance" ? "Public and Products Liability" : "Registration confirmation"}</text>
<text x="40" y="230" font-size="15" fill="#4A5B54">Policyholder</text><text x="40" y="256" font-size="20" font-weight="700">${esc(biz)}</text>
<text x="40" y="306" font-size="15" fill="#4A5B54">Insured person</text><text x="40" y="332" font-size="20">${esc(name)}</text>
<text x="40" y="382" font-size="15" fill="#4A5B54">${doc.type === "insurance" ? "Limit of indemnity" : "Registration number"}</text><text x="40" y="408" font-size="20">${doc.type === "insurance" ? "£2,000,000 any one occurrence" : String(500000 + biz.length * 9173)}</text>
<text x="40" y="458" font-size="15" fill="#4A5B54">Period of cover</text><text x="40" y="484" font-size="20">01/0${1 + (biz.length % 8)}/${year} to ${doc.status === "rejected" ? `31/0${1 + (biz.length % 8)}/${year - 1}` : `31/0${1 + (biz.length % 8)}/${year + 1}`}</text></g>
${[540, 566, 592, 618, 644].map((y, i) => `<rect x="40" y="${y}" width="${540 - i * 40}" height="10" rx="5" fill="#E1E9E5"/>`).join("")}
<circle cx="500" cy="760" r="54" fill="none" stroke="#0B6E4F" stroke-width="4" opacity=".6"/><text x="462" y="766" font-family="Arial" font-size="14" fill="#0B6E4F" opacity=".8">APPROVED</text></svg>`;
  }
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "private, max-age=300" } });
}
