import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as s from "./schema";
import { CATEGORIES, SERVICE_TEMPLATES, PROVIDERS, FIRST, LAST, REVIEW_TEXT, REPLIES } from "./seed-data";
import { DISTRICTS } from "@/lib/geo";
import { slugify } from "@/lib/format";
import { recomputeProviderStats } from "@/lib/stats";
import { QUICK_ACCOUNTS } from "./accounts";

type DB = PostgresJsDatabase<typeof s>;

export { QUICK_ACCOUNTS };

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seed(db: DB, opts: { log?: boolean } = {}) {
  const log = (...a: unknown[]) => opts.log && console.log(...a);
  const r = mulberry32(20261126);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = <T>(arr: T[]) => arr[Math.floor(r() * arr.length)]!;
  const chance = (p: number) => r() < p;
  const NOW = Date.now();
  const H = 3600_000;
  const D = 24 * H;
  const at = (ms: number) => new Date(ms);
  const roundPounds = (p: number) => Math.round(p / 500) * 500;
  const inward = () => `${int(1, 9)}${pick(["A", "B", "D", "E", "F", "G", "H", "J", "L", "N", "P", "Q", "R", "S", "T", "U", "W"])}${pick(["A", "B", "D", "E", "F", "G", "H", "J", "L", "N", "P", "Q", "R", "S", "T", "U", "W", "X", "Y", "Z"])}`;
  const jitter = (v: number) => v + (r() - 0.5) * 0.012;
  const nextMonday = (ms: number) => {
    const d = new Date(ms);
    const day = d.getUTCDay();
    const add = ((8 - day) % 7) || 7;
    d.setUTCDate(d.getUTCDate() + add);
    d.setUTCHours(9, 0, 0, 0);
    return d.getTime();
  };

  log("Clearing tables…");
  await db.execute(sql`TRUNCATE TABLE
    password_resets, saved_searches, favorites, disputes, reviews, notifications, messages, refunds, payouts, payments,
    quotes, job_invites, jobs, time_off, availability, services, provider_categories, categories, verification_docs,
    providers, users, settings RESTART IDENTITY CASCADE`);

  await db.insert(s.settings).values([
    { key: "commission", value: { basic: 0.15, pro: 0.1 } },
    { key: "serviceFee", value: 350 },
    { key: "depositPct", value: 0.3 },
    { key: "autoReleaseHours", value: 72 },
    { key: "proPlanPrice", value: 2900 },
    { key: "referralCredit", value: 1000 },
  ]);
  const COMMISSION = { basic: 0.15, pro: 0.1 };
  const SERVICE_FEE = 350;

  // Categories
  const catRows = await db
    .insert(s.categories)
    .values(
      CATEGORIES.map((c, i) => ({
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        description: c.description,
        priceHint: c.priceHint,
        fieldSchema: c.fields,
        sortOrder: i,
      })),
    )
    .returning();
  const cat = Object.fromEntries(catRows.map((c) => [c.slug, c]));

  // Admin
  const pw = (p: string) => bcrypt.hashSync(p, 8);
  const [admin] = await db
    .insert(s.users)
    .values({ role: "admin", name: "Amira Hussain", email: QUICK_ACCOUNTS.admin.email, passwordHash: pw(QUICK_ACCOUNTS.admin.password), avatarHue: 265, city: "Leeds" })
    .returning();

  // Providers
  log("Providers…");
  type ProRec = { id: string; seed: (typeof PROVIDERS)[number]; city: string; area: string; lat: number; lng: number; services: s.Service[]; plan: "basic" | "pro" };
  const pros: ProRec[] = [];
  const pendingHours = [19, 14, 9, 6, 3, 1];
  let pendingIdx = 0;
  for (const p of PROVIDERS) {
    const d = DISTRICTS[p.outward]!;
    const first = p.owner.split(" ")[0]!.toLowerCase();
    const domain = slugify(p.business).replace(/-(and|co|ltd|services)/g, "").replace(/-/g, "").slice(0, 18);
    const email = p.business === "Patel Plumbing & Heating" ? QUICK_ACCOUNTS.provider.email : `${first}@${domain}.co.uk`;
    const hue = int(0, 359);
    const [u] = await db
      .insert(s.users)
      .values({
        role: "provider",
        name: p.owner,
        email,
        passwordHash: pw(p.business === "Patel Plumbing & Heating" ? QUICK_ACCOUNTS.provider.password : `pro-${first}-2026`),
        avatarHue: hue,
        postcode: p.postcode,
        lat: d.lat,
        lng: d.lng,
        city: d.city,
        phone: `0${int(113, 161)} ${int(200, 999)} ${int(1000, 9999)}`,
        createdAt: at(NOW - int(120, 700) * D),
      })
      .returning();
    const plan = p.plan ?? "basic";
    const submitted =
      p.status === "pending" ? NOW - pendingHours[pendingIdx++ % pendingHours.length]! * H : NOW - int(90, 600) * D;
    const lat = d.lat + (r() - 0.5) * 0.045;
    const lng = d.lng + (r() - 0.5) * 0.07;
    await db.insert(s.providers).values({
      userId: u!.id,
      slug: slugify(p.business),
      businessName: p.business,
      bio: p.bio,
      businessType: p.business.includes("Ltd") || p.business.includes("Co.") ? "Limited company" : "Sole trader",
      yearsTrading: p.years,
      serviceRadiusKm: p.radius,
      basePostcode: p.postcode,
      area: d.area,
      city: d.city,
      lat,
      lng,
      verificationStatus: p.status,
      rejectionNote:
        p.status === "rejected"
          ? pick(["Insurance certificate has expired. Please upload a current policy.", "Name on photo ID does not match the account holder.", "Photo ID image is unreadable. Please upload a clearer scan."])
          : null,
      submittedAt: at(submitted),
      verifiedAt: p.status === "approved" ? at(submitted + int(3, 20) * H) : null,
      plan,
      planRenewsAt: plan === "pro" ? at(NOW + int(3, 27) * D) : null,
      payoutConnected: p.status === "approved",
      payoutBank: p.status === "approved" ? `${pick(["Barclays", "Lloyds", "HSBC", "NatWest", "Monzo", "Starling"])} ••${int(10, 99)}` : null,
      insured: !!p.insured,
      accreditation: p.accreditation ?? null,
      hue,
      onboardingStep: 6,
      createdAt: at(submitted - 2 * H),
    });
    await db.insert(s.providerCategories).values(p.cats.map((c) => ({ providerId: u!.id, categoryId: cat[c]!.id })));
    const factor = 0.9 + r() * 0.25;
    const svcValues = p.cats.flatMap((c, ci) =>
      SERVICE_TEMPLATES[c]!.slice(0, ci === 0 ? 4 : 2).map((t) => {
        const scale = (v: number) => (v === 0 ? 0 : roundPounds(v * factor));
        return {
          providerId: u!.id,
          categoryId: cat[c]!.id,
          title: t.title,
          description: t.description,
          priceFrom: scale(t.priceFrom),
          unit: t.unit,
          minimum: t.minimum ?? 1,
          durationMins: t.durationMins,
          options: {
            tiers: t.options?.tiers?.map((x) => ({ label: x.label, price: scale(x.price) })),
            addons: t.options?.addons?.map((x) => ({ label: x.label, price: scale(x.price) })),
          },
        };
      }),
    );
    const svc = await db.insert(s.services).values(svcValues).returning();
    const avail = [1, 2, 3, 4, 5].map((w) => ({ providerId: u!.id, weekday: w, startMin: 8 * 60, endMin: 18 * 60 }));
    if (chance(0.7)) avail.push({ providerId: u!.id, weekday: 6, startMin: 9 * 60, endMin: 13 * 60 });
    await db.insert(s.availability).values(avail);
    {
      const docs: (typeof s.verificationDocs.$inferInsert)[] = [
        { providerId: u!.id, type: "id", fileName: pick(["driving-licence.jpg", "passport-photo-page.jpg"]), url: "", sizeKb: int(900, 2400), status: p.status === "approved" ? "approved" : p.status === "rejected" ? "rejected" : "pending", uploadedAt: at(submitted - H) },
      ];
      if (p.insured || p.status === "rejected")
        docs.push({ providerId: u!.id, type: "insurance", fileName: `public-liability-${new Date(NOW).getFullYear()}.pdf`, url: "", sizeKb: int(150, 600), status: p.status === "approved" ? "approved" : p.status === "rejected" ? "rejected" : "pending", uploadedAt: at(submitted - H) });
      if (p.accreditation)
        docs.push({ providerId: u!.id, type: "certificate", fileName: p.accreditation.includes("Gas") ? "gas-safe-card.jpg" : "niceic-certificate.pdf", url: "", sizeKb: int(200, 900), status: p.status === "approved" ? "approved" : "pending", uploadedAt: at(submitted - H) });
      const inserted = await db.insert(s.verificationDocs).values(docs).returning({ id: s.verificationDocs.id });
      for (const d of inserted) await db.update(s.verificationDocs).set({ url: `/api/docs/${d.id}` }).where(sql`id = ${d.id}`);
      if (p.status !== "pending") {
        await db.update(s.verificationDocs).set({ reviewedBy: admin!.id, reviewedAt: at(submitted + 5 * H) }).where(sql`provider_id = ${u!.id}`);
      }
    }
    pros.push({ id: u!.id, seed: p, city: d.city, area: d.area, lat, lng, services: svc, plan });
  }
  const proBy = (name: string) => pros.find((p) => p.seed.business === name)!;
  const approved = pros.filter((p) => p.seed.status === "approved");

  // Customers
  log("Customers…");
  type Cust = { id: string; name: string; city: string; postcode: string; area: string; lat: number; lng: number; address: string };
  const custs: Cust[] = [];
  const cityOutwards: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(DISTRICTS)) (cityOutwards[v.city] ??= []).push(k);
  const streets = ["Ash Grove", "Cardigan Road", "Victoria Road", "Oak Lane", "Station Road", "Park View", "Mill Street", "Church Lane", "Elm Avenue", "Grove Terrace", "Kings Road", "Albert Street", "Beech Close", "Moor Lane", "Hill Top"];
  const makeCustomer = async (name: string, email: string, city: string, out: string, postcode: string, address: string, password?: string, createdDaysAgo = 200) => {
    const d = DISTRICTS[out]!;
    const [u] = await db
      .insert(s.users)
      .values({
        role: "customer",
        name,
        email,
        passwordHash: pw(password ?? `customer-${slugify(name)}-2026`),
        avatarHue: int(0, 359),
        postcode,
        lat: d.lat,
        lng: d.lng,
        city,
        cardLast4: "4242",
        referralCode: name.split(" ")[0]!.toUpperCase().slice(0, 5) + int(10, 99),
        createdAt: at(NOW - createdDaysAgo * D),
      })
      .returning();
    const c = { id: u!.id, name, city, postcode, area: d.area, lat: jitter(d.lat), lng: jitter(d.lng), address };
    custs.push(c);
    return c;
  };
  const sarah = await makeCustomer("Sarah Khan", QUICK_ACCOUNTS.customer.email, "Leeds", "LS6", "LS6 2AB", "14 Ash Grove, Headingley", QUICK_ACCOUNTS.customer.password, 320);
  const named: Record<string, Cust> = {};
  const fixed: [string, string, string][] = [
    ["Daniel Walker", "Leeds", "LS13"],
    ["Martin Lowe", "Leeds", "LS6"],
    ["Karim Ahmed", "Leeds", "LS4"],
    ["Joanna Morris", "Leeds", "LS12"],
    ["Alice Clarke", "Leeds", "LS5"],
    ["Rebecca Shaw", "Leeds", "LS18"],
    ["Tom Byrne", "Birmingham", "B29"],
    ["Owen Price", "Manchester", "M4"],
    ["Leah Grant", "Birmingham", "B18"],
  ];
  for (const [n, c, o] of fixed) {
    named[n] = await makeCustomer(n, `${n.toLowerCase().replace(" ", ".")}@${pick(["gmail.com", "outlook.com", "icloud.com", "yahoo.co.uk"])}`, c, o, `${o} ${inward()}`, `${int(2, 140)} ${pick(streets)}, ${DISTRICTS[o]!.area}`, undefined, int(40, 300));
  }
  const usedNames = new Set(custs.map((c) => c.name));
  const cityPlan = [...Array(16).fill("Leeds"), ...Array(19).fill("Manchester"), ...Array(15).fill("Birmingham")];
  for (const city of cityPlan) {
    let name = "";
    do name = `${pick(FIRST)} ${pick(LAST)}`;
    while (usedNames.has(name));
    usedNames.add(name);
    const out = pick(cityOutwards[city]!);
    await makeCustomer(name, `${name.toLowerCase().replace(" ", ".")}${int(1, 99)}@${pick(["gmail.com", "outlook.com", "icloud.com", "hotmail.co.uk"])}`, city, out, `${out} ${inward()}`, `${int(2, 180)} ${pick(streets)}, ${DISTRICTS[out]!.area}`, undefined, int(10, 400));
  }

  // Jobs
  log("Jobs…");
  let jobCount = 0;
  const tierFor = (svc: s.Service) => {
    const tiers = svc.options.tiers;
    if (tiers && tiers.length) {
      const t = pick(tiers);
      return { amount: t.price, lineItems: [{ label: `${svc.title}, ${t.label}`, amount: t.price }] };
    }
    if (svc.unit === "hour") {
      const h = svc.minimum + int(0, 2);
      return { amount: svc.priceFrom * h, lineItems: [{ label: `${svc.title}, ${h} hours`, amount: svc.priceFrom * h }] };
    }
    if (svc.unit === "callout") {
      const parts = chance(0.5) ? roundPounds(int(15, 80) * 100) : 0;
      const items = [{ label: `${svc.title} call-out`, amount: svc.priceFrom }];
      if (parts) items.push({ label: "Parts", amount: parts });
      return { amount: svc.priceFrom + parts, lineItems: items };
    }
    const amt = roundPounds(int(120, 650) * 100);
    return { amount: amt, lineItems: [{ label: svc.title, amount: amt }] };
  };
  const detailsFor = (slug: string) => {
    const out: Record<string, string> = {};
    for (const f of cat[slug]!.fieldSchema) {
      if (f.type === "select" && f.options) out[f.key] = pick(f.options);
      else if (f.type === "number") out[f.key] = String(int(1, 4));
      else if (f.key === "boilerMake") out[f.key] = pick(["Worcester Bosch", "Vaillant", "Baxi", "Ideal", "Grohe"]);
      else if (f.key === "brand") out[f.key] = pick(["Bosch", "Beko", "Hotpoint", "Samsung", "Miele"]);
      else if (f.key === "fromPostcode") out[f.key] = `${pick(Object.keys(DISTRICTS))} ${inward()}`;
    }
    return out;
  };

  type NewJob = typeof s.jobs.$inferInsert;
  const insertJob = async (j: NewJob) => {
    const [row] = await db.insert(s.jobs).values(j).returning();
    jobCount++;
    return row!;
  };
  const pay = async (job: s.Job, pro: ProRec, mode: "full" | "deposit", status: "held" | "released" | "refunded", whenMs: number) => {
    const rate = COMMISSION[pro.plan];
    const amount = job.amount!;
    const fee = Math.round(amount * rate);
    if (mode === "full") {
      await db.insert(s.payments).values({ jobId: job.id, kind: "full", amount: amount + SERVICE_FEE, platformFee: fee, serviceFee: SERVICE_FEE, cardLast4: "4242", reference: `pay_${job.number}${int(1000, 9999)}`, status, refundedAmount: status === "refunded" ? amount + SERVICE_FEE : 0, createdAt: at(whenMs) });
    } else {
      const dep = Math.round((amount + SERVICE_FEE) * 0.3);
      await db.insert(s.payments).values({ jobId: job.id, kind: "deposit", amount: dep, platformFee: Math.round(fee * 0.3), serviceFee: SERVICE_FEE, cardLast4: "4242", reference: `pay_${job.number}${int(1000, 9999)}`, status, createdAt: at(whenMs) });
      if (status === "released")
        await db.insert(s.payments).values({ jobId: job.id, kind: "balance", amount: amount + SERVICE_FEE - dep, platformFee: fee - Math.round(fee * 0.3), serviceFee: 0, cardLast4: "4242", reference: `pay_${job.number}${int(1000, 9999)}b`, status, createdAt: at((job.completedAt ?? new Date(whenMs)).getTime()) });
    }
    return { fee, rate };
  };
  const quoteSet = async (job: s.Job, winner: ProRec | null, others: ProRec[], acceptedStatus: "accepted" | "pending") => {
    const base = job.amount ?? roundPounds(int(90, 400) * 100);
    const list = winner ? [winner, ...others] : others;
    let i = 0;
    for (const p of list) {
      const isWinner = winner && p.id === winner.id;
      const amount = isWinner ? base : roundPounds(base * (0.75 + r() * 0.6));
      await db.insert(s.jobInvites).values({ jobId: job.id, providerId: p.id, createdAt: job.createdAt }).onConflictDoNothing();
      await db.insert(s.quotes).values({
        jobId: job.id,
        providerId: p.id,
        amount,
        message: pick([
          "Happy to help. Price includes labour and I can bring any small parts needed.",
          "I can do this on your preferred date. Price is fixed unless we find something unexpected.",
          "Done plenty of these locally. Quote covers everything you've described.",
          "Can come a day earlier if that helps. Price includes a full check afterwards.",
        ]),
        availableFrom: job.preferredDate ?? null,
        validUntil: at(job.createdAt!.getTime() + 5 * D),
        status: acceptedStatus === "accepted" ? (isWinner ? "accepted" : "declined") : "pending",
        createdAt: at(job.createdAt!.getTime() + (int(8, 50) + i * int(15, 90)) * 60_000),
      });
      i++;
    }
  };
  const msgs = async (jobId: string, list: { from: string | null; body: string; at: number; image?: string; system?: boolean }[]) => {
    if (!list.length) return;
    await db.insert(s.messages).values(list.map((m) => ({ jobId, senderId: m.from, body: m.body, imageUrl: m.image ?? null, system: !!m.system, createdAt: at(m.at), readAt: at(m.at + 5 * 60_000) })));
  };
  const othersInCat = (p: ProRec, slug: string, n: number) =>
    approved.filter((x) => x.id !== p.id && x.city === p.city && x.seed.cats.includes(slug)).slice(0, n);

  // 120 reviewed jobs (history)
  const weighted: ProRec[] = approved.flatMap((p) => Array(p.seed.weight ?? 2).fill(p));
  const forcedSarah = [proBy("Brightside Cleaning Co."), proBy("North Leeds Electrical"), proBy("Oakwood Odd Jobs"), proBy("Patel Plumbing & Heating")];
  for (let i = 0; i < 120; i++) {
    const pro = i < forcedSarah.length ? forcedSarah[i]! : pick(weighted);
    const cityCusts = custs.filter((c) => c.city === pro.city);
    const cust = i < forcedSarah.length ? sarah : pick(cityCusts);
    const slug = pro.seed.cats[0]!;
    const svc = pick(pro.services.filter((x) => x.categoryId === cat[slug]!.id));
    const priced = tierFor(svc);
    const type = svc.unit === "quote" || chance(0.45) ? "quote" : "instant";
    const created = NOW - int(12, 300) * D - int(0, 10) * H;
    const sched = created + int(2, 9) * D + int(8, 15) * H - (created % D);
    const done = sched + Math.round(svc.durationMins / 60) * H;
    const mode = chance(0.2) ? "deposit" : "full";
    const job = await insertJob({
      customerId: cust.id,
      providerId: pro.id,
      categoryId: cat[slug]!.id,
      serviceId: type === "instant" ? svc.id : null,
      type,
      title: svc.title === "Carpet and upholstery" ? "Carpet clean" : svc.title,
      description: type === "quote" ? "Details in the form above. Flexible on timing." : "",
      details: detailsFor(slug),
      lineItems: priced.lineItems,
      address: cust.address,
      postcode: cust.postcode,
      area: cust.area,
      city: cust.city,
      lat: cust.lat,
      lng: cust.lng,
      scheduledAt: at(sched),
      amount: priced.amount,
      serviceFee: SERVICE_FEE,
      commissionRate: COMMISSION[pro.plan],
      payMode: mode,
      status: "reviewed",
      createdAt: at(created),
      acceptedAt: at(created + int(1, 6) * H),
      paidAt: at(created + int(6, 10) * H),
      startedAt: at(sched + 5 * 60_000),
      providerFinishedAt: at(done),
      completedAt: at(done + int(1, 20) * H),
      releasedAt: at(done + int(1, 20) * H),
    });
    if (type === "quote") await quoteSet(job, pro, othersInCat(pro, slug, int(0, 2)), "accepted");
    const { fee } = await pay(job, pro, mode, "released", job.paidAt!.getTime());
    const paidOut = nextMonday(job.releasedAt!.getTime());
    await db.insert(s.payouts).values({ providerId: pro.id, jobId: job.id, amount: job.amount! - fee, status: paidOut < NOW ? "paid" : "scheduled", scheduledFor: at(paidOut), paidAt: paidOut < NOW ? at(paidOut) : null, createdAt: job.releasedAt! });
    const roll = r();
    const rating = roll < 0.7 ? 5 : roll < 0.92 ? 4 : roll < 0.98 ? 3 : 2;
    const asp = () => Math.max(1, Math.min(5, rating + (chance(0.25) ? -1 : 0)));
    const texts = REVIEW_TEXT[slug]!;
    const text = rating >= 5 ? pick(texts.slice(0, -1)) : rating === 4 ? pick(texts) : texts[texts.length - 1]!;
    const reply = chance(0.4) ? pick(REPLIES) : null;
    await db.insert(s.reviews).values({ jobId: job.id, providerId: pro.id, customerId: cust.id, rating, quality: asp(), punctuality: asp(), value: asp(), text, providerReply: reply, repliedAt: reply ? at(job.completedAt!.getTime() + 2 * D) : null, createdAt: at(job.completedAt!.getTime() + int(2, 30) * H) });
    if (chance(0.5))
      await msgs(job.id, [
        { from: cust.id, body: pick(["Hi, is there parking outside?", "Could you text when you're on the way?", "Thanks for booking in. Gate code is 2580."]), at: job.paidAt!.getTime() + H },
        { from: pro.id, body: pick(["No problem, see you then.", "Will do, thanks!", "Great, all noted."]), at: job.paidAt!.getTime() + 2 * H },
      ]);
  }

  // --- Sarah's live jobs ---
  log("Customer account jobs…");
  const patel = proBy("Patel Plumbing & Heating");
  const aire = proBy("Aire Heating Services");
  const leedsGas = proBy("Leeds Gas & Boiler Co.");
  const brightside = proBy("Brightside Cleaning Co.");
  const greenMile = proBy("Green Mile Gardens");

  // A. Boiler repair, in progress with Patel
  // Anchor live jobs to clock times so the data reads well whenever the daily reseed runs.
  const TODAY = Math.floor(NOW / D) * D;
  const aStart = TODAY - D + 9 * H;
  const aCreated = TODAY - 3 * D + 9 * H + 12 * 60_000;
  const jobA = await insertJob({
    customerId: sarah.id, providerId: patel.id, categoryId: cat.plumbing!.id, type: "quote", title: "Boiler not heating, fault EA229",
    description: "Boiler shows fault EA229 and the radiators stay cold. Hot water works. Combi boiler in the kitchen cupboard.",
    details: { issue: "Boiler not heating", boilerMake: "Worcester Bosch", age: "5 to 10 years", urgency: "Within 48 hours" },
    lineItems: [{ label: "Boiler repair (accepted quote)", amount: 14500 }],
    address: sarah.address, postcode: sarah.postcode, area: sarah.area, city: sarah.city, lat: sarah.lat, lng: sarah.lng,
    scheduledAt: at(aStart), budgetMin: 10000, budgetMax: 25000, amount: 14500, serviceFee: SERVICE_FEE, commissionRate: COMMISSION.pro, payMode: "full",
    status: "in_progress", createdAt: at(aCreated), acceptedAt: at(aCreated + 110 * 60_000), paidAt: at(aCreated + 111 * 60_000), startedAt: at(aStart + 5 * 60_000), providerFinishedAt: at(aStart + 70 * 60_000),
  });
  const qa = [
    { p: patel, amount: 14500, mins: 14, msg: "EA229 on a Worcester is usually the flame sensor or a blocked condensate pipe. I carry both parts, so most likely one visit.", st: "accepted" as const },
    { p: aire, amount: 18000, mins: 38, msg: "Can come a day earlier. Price covers the diagnosis, a sensor and a full service check.", st: "declined" as const },
    { p: leedsGas, amount: 9500, mins: 124, msg: "£45 per extra hour after the first. Parts quoted on the day.", st: "declined" as const },
  ];
  for (const q of qa) {
    await db.insert(s.jobInvites).values({ jobId: jobA.id, providerId: q.p.id, createdAt: at(aCreated) });
    await db.insert(s.quotes).values({ jobId: jobA.id, providerId: q.p.id, amount: q.amount, message: q.msg, validUntil: at(aCreated + 4 * D), status: q.st, availableFrom: "Within 48 hours", createdAt: at(aCreated + q.mins * 60_000) });
  }
  await pay(jobA, patel, "full", "held", jobA.paidAt!.getTime());
  await msgs(jobA.id, [
    { from: patel.id, body: "Thanks for accepting, Sarah. Could you send a photo of the pressure gauge on the front of the boiler?", at: aCreated + 115 * 60_000 },
    { from: sarah.id, body: "Here you go. It reads just under 1 bar.", at: aCreated + 122 * 60_000, image: "art:gauge" },
    { from: patel.id, body: "Low pressure, that fits. I'll bring a filling loop and the sensor.", at: aCreated + 124 * 60_000 },
    { from: null, body: "Raj started the job", at: aStart + 5 * 60_000, system: true },
    { from: patel.id, body: "Condensate pipe was frozen and blocked. Cleared and lagged it, repressurised to 1.5 bar. Heating is back on.", at: aStart + 62 * 60_000 },
    { from: null, body: "Raj marked the job as finished", at: aStart + 70 * 60_000, system: true },
  ]);

  // B. Hallway painting, 3 quotes waiting
  const bCreated = NOW - 2 * D + 2 * H;
  const jobB = await insertJob({
    customerId: sarah.id, categoryId: cat.painting!.id, type: "quote", title: "Paint hallway, stairs and landing",
    description: "Hallway, stairs and landing in a terraced house. Walls and ceilings, white woodwork. Some filling needed around the banister.",
    details: { rooms: "3", surfaces: "Walls, ceilings and woodwork", paint: "Pro supplies it" },
    address: sarah.address, postcode: sarah.postcode, area: sarah.area, city: sarah.city, lat: sarah.lat, lng: sarah.lng,
    preferredDate: "Next two weeks", budgetMin: 30000, budgetMax: 60000, status: "quoted", createdAt: at(bCreated),
  });
  const painters = [proBy("Chapel Allerton Decorators"), proBy("Oakwood Odd Jobs"), proBy("Horsforth Handyman")];
  const bq = [
    { amount: 42000, mins: 35, msg: "Two days including prep, two coats on walls and ceilings, woodwork in satinwood. Dust sheets throughout." },
    { amount: 34000, mins: 95, msg: "Can start next Monday. Price includes all paint and filler." },
    { amount: 48000, mins: 260, msg: "Three days so the woodwork can dry properly between coats. Premium Dulux paint included." },
  ];
  for (let i = 0; i < painters.length; i++) {
    await db.insert(s.jobInvites).values({ jobId: jobB.id, providerId: painters[i]!.id, createdAt: at(bCreated) });
    await db.insert(s.quotes).values({ jobId: jobB.id, providerId: painters[i]!.id, amount: bq[i]!.amount, message: bq[i]!.msg, availableFrom: "Next week", validUntil: at(NOW + (3 + i) * D), createdAt: at(bCreated + bq[i]!.mins * 60_000) });
  }

  // C. End of tenancy clean, completed, waiting for review
  const eot = brightside.services.find((x) => x.title === "End of tenancy clean")!;
  const tier3 = eot.options.tiers?.[3] ?? { label: "3 bed", price: 21000 };
  const addon = eot.options.addons?.[0] ?? { label: "Carpet steam clean", price: 4500 };
  const cSched = NOW - 3 * D - (NOW % D) + 8 * H;
  const jobC = await insertJob({
    customerId: sarah.id, providerId: brightside.id, categoryId: cat.cleaning!.id, serviceId: eot.id, type: "instant", title: "End of tenancy clean",
    details: { cleanType: "End of tenancy", bedrooms: "3", bathrooms: "2", products: "Pro brings them" },
    lineItems: [{ label: `End of tenancy clean, ${tier3.label}`, amount: tier3.price }, { label: addon.label, amount: addon.price }],
    address: "7 Victoria Road, Hyde Park", postcode: "LS6 1DR", area: "Hyde Park", city: "Leeds", lat: 53.812, lng: -1.565,
    scheduledAt: at(cSched), amount: tier3.price + addon.price, serviceFee: SERVICE_FEE, commissionRate: COMMISSION.pro, payMode: "full", status: "payout_released",
    createdAt: at(cSched - 6 * D), acceptedAt: at(cSched - 6 * D), paidAt: at(cSched - 6 * D + 60_000), startedAt: at(cSched + 4 * 60_000), providerFinishedAt: at(cSched + 5 * H), completedAt: at(cSched + 9 * H), releasedAt: at(cSched + 9 * H),
  });
  const cFee = (await pay(jobC, brightside, "full", "released", jobC.paidAt!.getTime())).fee;
  await db.insert(s.payouts).values({ providerId: brightside.id, jobId: jobC.id, amount: jobC.amount! - cFee, status: "scheduled", scheduledFor: at(nextMonday(NOW)), createdAt: jobC.releasedAt! });
  await msgs(jobC.id, [
    { from: sarah.id, body: "Keys are with the letting agent on Otley Road. Inventory check is Monday at 10am.", at: jobC.paidAt!.getTime() + 10 * 60_000 },
    { from: brightside.id, body: "Perfect, we'll pick them up at 7:45. Two of us will be there.", at: jobC.paidAt!.getTime() + 40 * 60_000 },
    { from: null, body: "Laura started the job", at: jobC.startedAt!.getTime(), system: true },
    { from: brightside.id, body: "All done! Keys returned to the agent. Photos of each room attached.", at: jobC.providerFinishedAt!.getTime(), image: "art:clean" },
  ]);

  // D. Garden clearance, disputed
  const dPaid = NOW - 6 * D;
  const jobD = await insertJob({
    customerId: sarah.id, providerId: greenMile.id, categoryId: cat.gardening!.id, type: "quote", title: "Garden clearance, front and back",
    description: "Back garden overgrown with brambles. Front hedge needs cutting back hard. Green waste to be taken away.",
    details: { work: "Garden clearance", size: "Medium", waste: "Yes" },
    lineItems: [{ label: "Garden clearance (accepted quote)", amount: 18000 }],
    address: sarah.address, postcode: sarah.postcode, area: sarah.area, city: sarah.city, lat: sarah.lat, lng: sarah.lng,
    scheduledAt: at(NOW - 4 * D), amount: 18000, serviceFee: SERVICE_FEE, commissionRate: COMMISSION.basic, payMode: "full", status: "disputed", statusBeforeDispute: "in_progress",
    createdAt: at(dPaid - 2 * D), acceptedAt: at(dPaid - 5 * H), paidAt: at(dPaid), startedAt: at(NOW - 4 * D), providerFinishedAt: at(NOW - 4 * D + 6 * H),
  });
  await db.insert(s.jobInvites).values({ jobId: jobD.id, providerId: greenMile.id, createdAt: jobD.createdAt });
  await db.insert(s.quotes).values({ jobId: jobD.id, providerId: greenMile.id, amount: 18000, message: "One day for two of us including waste removal.", validUntil: at(dPaid + 2 * D), status: "accepted", createdAt: at(dPaid - 2 * D + 70 * 60_000) });
  await pay(jobD, greenMile, "full", "held", dPaid);
  await msgs(jobD.id, [
    { from: greenMile.id, body: "Back garden is done. Hedge needs a second visit as it's raining hard, can come Saturday.", at: jobD.providerFinishedAt!.getTime() },
    { from: sarah.id, body: "The job was meant to be one visit and there are two bags of waste left on the drive.", at: jobD.providerFinishedAt!.getTime() + 3 * H },
  ]);
  await db.insert(s.disputes).values({
    jobId: jobD.id, openedBy: sarah.id, reason: "Work not finished",
    details: "Back garden was cleared but the front hedge wasn't cut and two bags of waste were left on the drive.",
    evidence: ["art:hedge", "art:bags"],
    providerResponse: "Hedge needed a second visit as it was raining. Offered to come back Saturday. Waste bags are for council collection.",
    createdAt: at(NOW - 3 * D),
  });

  // --- Raj (Patel) live work ---
  log("Provider account jobs…");
  const leedsPlumbers = [patel, aire, leedsGas];
  const reqs = [
    { c: named["Daniel Walker"]!, title: "Leaking kitchen tap", desc: "Drips constantly from the base of the swivel spout. Tap is about 6 years old. Happy to replace it if that's cheaper than a repair.", details: { issue: "Leak", boilerMake: "Grohe", age: "5 to 10 years", urgency: "This week" }, ago: 40 * 60_000, budget: [6000, 10000], quoters: [aire, leedsGas] },
    { c: named["Rebecca Shaw"]!, title: "New radiator in loft room", desc: "Loft conversion needs one double radiator connected to the existing system. Pipe run of about 4 m.", details: { issue: "New installation", boilerMake: "Vaillant", age: "Under 5 years", urgency: "Flexible" }, ago: 2 * H, budget: [25000, 40000], quoters: [] },
    { c: named["Joanna Morris"]!, title: "Shower pressure very low", desc: "Mixer shower has had weak pressure for a month. Other taps are fine.", details: { issue: "Low water pressure", boilerMake: "Mira", age: "Over 10 years", urgency: "This week" }, ago: 5 * H, budget: [8000, 15000], quoters: [aire] },
    { c: named["Alice Clarke"]!, title: "Annual boiler service", desc: "Combi boiler due its yearly service. Weekday mornings are best.", details: { issue: "Gas safety certificate", boilerMake: "Baxi", age: "5 to 10 years", urgency: "Flexible" }, ago: 22 * H, budget: [7000, 10000], quoters: [aire, leedsGas] },
  ];
  for (const q of reqs) {
    const job = await insertJob({
      customerId: q.c.id, categoryId: cat.plumbing!.id, type: "quote", title: q.title, description: q.desc, details: q.details,
      address: q.c.address, postcode: q.c.postcode, area: q.c.area, city: q.c.city, lat: q.c.lat, lng: q.c.lng,
      preferredDate: q.ago < 3 * H ? "Within 3 days" : "Next week", budgetMin: q.budget[0], budgetMax: q.budget[1],
      status: q.quoters.length ? "quoted" : "requested", createdAt: at(NOW - q.ago), photos: q.title.includes("tap") ? ["art:tap", "art:sink"] : [],
    });
    for (const p of leedsPlumbers) await db.insert(s.jobInvites).values({ jobId: job.id, providerId: p.id, createdAt: job.createdAt });
    let k = 0;
    for (const p of q.quoters)
      await db.insert(s.quotes).values({ jobId: job.id, providerId: p.id, amount: roundPounds((q.budget[0]! + (q.budget[1]! - q.budget[0]!) * (0.3 + 0.3 * k)) ), message: "Can do this within the week. Price includes labour and standard parts.", validUntil: at(NOW + 3 * D), createdAt: at(NOW - q.ago + (20 + 30 * k++) * 60_000) });
  }
  // Patel's own pending quotes
  for (const [c, title, amt] of [
    [named["Karim Ahmed"]!, "Replace bathroom radiator valves", 12000],
    [named["Martin Lowe"]!, "Outside tap fitting", 9500],
  ] as const) {
    const job = await insertJob({
      customerId: c.id, categoryId: cat.plumbing!.id, type: "quote", title, description: "Details in the form.",
      details: { issue: "New installation", age: "Not sure", urgency: "Flexible" },
      address: c.address, postcode: c.postcode, area: c.area, city: c.city, lat: c.lat, lng: c.lng, preferredDate: "Flexible",
      budgetMin: 8000, budgetMax: 15000, status: "quoted", createdAt: at(NOW - int(1, 3) * D),
    });
    await db.insert(s.jobInvites).values({ jobId: job.id, providerId: patel.id, createdAt: job.createdAt });
    await db.insert(s.quotes).values({ jobId: job.id, providerId: patel.id, amount: amt, message: "Can fit this in on a weekday morning. Fixed price including parts.", validUntil: at(NOW + 2 * D), createdAt: at(job.createdAt!.getTime() + 22 * 60_000) });
  }
  // Patel paid upcoming
  const cert = patel.services.find((x) => x.title.startsWith("Landlord"))!;
  const lowe = named["Martin Lowe"]!;
  const jobF = await insertJob({
    customerId: lowe.id, providerId: patel.id, categoryId: cat.plumbing!.id, serviceId: cert.id, type: "instant", title: "Landlord gas safety certificate",
    details: { issue: "Gas safety certificate", urgency: "This week" }, lineItems: [{ label: "Landlord gas safety certificate, Boiler + hob", amount: cert.options.tiers?.[1]?.price ?? 7500 }],
    address: "3 Cardigan Road, Headingley", postcode: lowe.postcode, area: lowe.area, city: lowe.city, lat: lowe.lat, lng: lowe.lng,
    scheduledAt: at(NOW < TODAY + 12 * H ? TODAY + 13.5 * H : TODAY + D + 13.5 * H), amount: cert.options.tiers?.[1]?.price ?? 7500, serviceFee: SERVICE_FEE, commissionRate: COMMISSION.pro, payMode: "full", status: "paid",
    createdAt: at(NOW - 3 * D), acceptedAt: at(NOW - 3 * D), paidAt: at(NOW - 3 * D + 60_000),
  });
  await pay(jobF, patel, "full", "held", jobF.paidAt!.getTime());

  // Tom Byrne dispute in Birmingham
  const selly = proBy("Selly Oak Handyman");
  const tom = named["Tom Byrne"]!;
  const jobT = await insertJob({
    customerId: tom.id, providerId: selly.id, categoryId: cat.handyman!.id, type: "quote", title: "Wardrobe assembly",
    description: "Two PAX wardrobes with sliding doors.", details: { tasks: "Furniture assembly", duration: "Half a day" }, lineItems: [{ label: "Wardrobe assembly (accepted quote)", amount: 21000 }],
    address: tom.address, postcode: tom.postcode, area: tom.area, city: tom.city, lat: tom.lat, lng: tom.lng,
    scheduledAt: at(NOW - 2 * D), amount: 21000, serviceFee: SERVICE_FEE, commissionRate: COMMISSION.basic, payMode: "full", status: "disputed", statusBeforeDispute: "in_progress",
    createdAt: at(NOW - 6 * D), acceptedAt: at(NOW - 5 * D), paidAt: at(NOW - 5 * D), startedAt: at(NOW - 2 * D), providerFinishedAt: at(NOW - 2 * D + 4 * H),
  });
  await db.insert(s.quotes).values({ jobId: jobT.id, providerId: selly.id, amount: 21000, message: "Half a day for both wardrobes, fixed to the wall.", validUntil: at(NOW - 3 * D), status: "accepted", createdAt: at(NOW - 6 * D + 2 * H) });
  await pay(jobT, selly, "full", "held", jobT.paidAt!.getTime());
  await db.insert(s.disputes).values({ jobId: jobT.id, openedBy: tom.id, reason: "Damage to property", details: "A sliding door was scratched during assembly and the skirting board was chipped.", evidence: ["art:scratch"], createdAt: at(NOW - 6 * H) });

  // Remaining mix across other pros
  log("Other statuses…");
  const mixed: { status: s.JobStatus; n: number }[] = [
    { status: "cancelled", n: 3 },
    { status: "refunded", n: 2 },
    { status: "in_progress", n: 2 },
    { status: "paid", n: 2 },
    { status: "payout_released", n: 5 },
    { status: "requested", n: 2 },
    { status: "declined", n: 2 },
  ];
  const pool = approved.filter((p) => ![patel.id, brightside.id].includes(p.id));
  for (const m of mixed) {
    for (let i = 0; i < m.n; i++) {
      const pro = pick(pool);
      const cust = pick(custs.filter((c) => c.city === pro.city && c.id !== sarah.id));
      const slug = pro.seed.cats[0]!;
      const svc = pick(pro.services.filter((x) => x.categoryId === cat[slug]!.id && x.unit !== "quote"));
      const priced = tierFor(svc);
      const created = m.status === "requested" ? NOW - int(1, 20) * H : NOW - int(2, 12) * D;
      const sched =
        m.status === "paid" ? TODAY + int(1, 6) * D + int(8, 15) * H : m.status === "in_progress" ? TODAY - D + int(9, 14) * H : created + int(1, 3) * D;
      const hasPro = m.status !== "requested";
      const job = await insertJob({
        customerId: cust.id, providerId: hasPro ? pro.id : null, categoryId: cat[slug]!.id, serviceId: m.status === "requested" ? null : svc.id,
        type: m.status === "requested" ? "quote" : "instant", title: m.status === "requested" ? `${svc.title} needed` : svc.title,
        description: m.status === "requested" ? "Looking for someone this week if possible." : "", details: detailsFor(slug), lineItems: hasPro ? priced.lineItems : [],
        address: cust.address, postcode: cust.postcode, area: cust.area, city: cust.city, lat: cust.lat, lng: cust.lng,
        scheduledAt: hasPro ? at(sched) : null, preferredDate: m.status === "requested" ? "This week" : null,
        amount: hasPro ? priced.amount : null, serviceFee: SERVICE_FEE, commissionRate: COMMISSION[pro.plan], payMode: hasPro ? "full" : null,
        status: m.status, createdAt: at(created),
        acceptedAt: hasPro && m.status !== "declined" ? at(created + H) : null,
        paidAt: ["paid", "in_progress", "payout_released", "refunded", "cancelled"].includes(m.status) ? at(created + 2 * H) : null,
        startedAt: ["in_progress", "payout_released"].includes(m.status) ? at(sched) : null,
        providerFinishedAt: m.status === "payout_released" ? at(sched + 3 * H) : null,
        completedAt: m.status === "payout_released" ? at(sched + 8 * H) : null,
        releasedAt: m.status === "payout_released" ? at(sched + 8 * H) : null,
        cancelledAt: m.status === "cancelled" || m.status === "refunded" ? at(created + int(5, 30) * H) : null,
      });
      if (m.status === "requested") {
        for (const p of approved.filter((x) => x.city === pro.city && x.seed.cats.includes(slug)))
          await db.insert(s.jobInvites).values({ jobId: job.id, providerId: p.id, createdAt: job.createdAt });
      }
      if (["paid", "in_progress"].includes(m.status)) await pay(job, pro, "full", "held", job.paidAt!.getTime());
      if (m.status === "payout_released") {
        const { fee } = await pay(job, pro, "full", "released", job.paidAt!.getTime());
        const when = nextMonday(job.releasedAt!.getTime());
        await db.insert(s.payouts).values({ providerId: pro.id, jobId: job.id, amount: job.amount! - fee, status: when < NOW ? "paid" : "scheduled", scheduledFor: at(when), paidAt: when < NOW ? at(when) : null, createdAt: job.releasedAt! });
      }
      if (m.status === "cancelled" || m.status === "refunded") {
        await pay(job, pro, "full", "refunded", job.paidAt!.getTime());
        await db.insert(s.refunds).values({ jobId: job.id, amount: job.amount! + SERVICE_FEE, reason: m.status === "cancelled" ? "Cancelled by customer more than 48 hours before" : "Pro unable to attend, refunded by Handly", createdBy: m.status === "refunded" ? admin!.id : cust.id, createdAt: job.cancelledAt! });
      }
    }
  }

  // Favourites, saved searches, notifications
  await db.insert(s.favorites).values([
    { userId: sarah.id, providerId: brightside.id },
    { userId: sarah.id, providerId: proBy("North Leeds Electrical").id },
    { userId: sarah.id, providerId: patel.id },
  ]);
  await db.insert(s.savedSearches).values([
    { userId: sarah.id, label: "Cleaning near LS6, verified only", query: "category=cleaning&postcode=LS6+2AB&radius=10&verified=1", lastSeenAt: at(NOW - 20 * D) },
    { userId: sarah.id, label: "Gardening within 5 km", query: "category=gardening&postcode=LS6+2AB&radius=5", lastSeenAt: at(NOW - 2 * D) },
  ]);
  const N = (userId: string, type: string, title: string, body: string, href: string, ms: number, read = false) => ({
    userId, type, title, body, href, createdAt: at(ms), readAt: read ? at(ms + H) : null, emailSubject: title,
  });
  await db.insert(s.notifications).values([
    N(sarah.id, "quote", "New quote from Chapel Allerton Decorators", "£420 for your hallway painting job", `/account/jobs/${jobB.id}/quotes`, bCreated + 35 * 60_000),
    N(sarah.id, "quote", "New quote from Oakwood Odd Jobs", "£340 for your hallway painting job", `/account/jobs/${jobB.id}/quotes`, bCreated + 95 * 60_000),
    N(sarah.id, "quote", "New quote from Horsforth Handyman", "£480 for your hallway painting job", `/account/jobs/${jobB.id}/quotes`, bCreated + 260 * 60_000, true),
    N(sarah.id, "job", "Is your boiler repair done?", "Raj marked it finished. Confirm to release payment, or open a dispute.", `/account/jobs/${jobA.id}`, aStart + 70 * 60_000),
    N(sarah.id, "review", "How did Brightside Cleaning Co. do?", "Leave a review for your end of tenancy clean.", `/account/jobs/${jobC.id}/review`, jobC.completedAt!.getTime() + H, true),
    N(sarah.id, "dispute", "We're reviewing your dispute", "Our team will reply within 3 working days. Your payment stays on hold.", `/account/jobs/${jobD.id}`, NOW - 3 * D + H, true),
    N(patel.id, "request", "New job near you: Leaking kitchen tap", "Bramley · budget £60–£100", "/pro/requests", NOW - 40 * 60_000),
    N(patel.id, "request", "New job near you: New radiator in loft room", "Horsforth · budget £250–£400", "/pro/requests", NOW - 2 * H),
    N(patel.id, "payment", "Sarah Khan paid £148.50", "Money is held until the job is complete.", `/pro/jobs/${jobA.id}`, jobA.paidAt!.getTime(), true),
    N(patel.id, "booking", "New booking: Landlord gas safety certificate", "Martin Lowe booked you.", `/pro/jobs/${jobF.id}`, jobF.paidAt!.getTime(), true),
    N(admin!.id, "verification", "6 pros waiting for verification", "Oldest has been waiting 19 hours.", "/admin/verification", NOW - H),
    N(admin!.id, "dispute", "New dispute: Wardrobe assembly", "Tom Byrne vs Selly Oak Handyman", "/admin/disputes", NOW - 6 * H),
  ]);

  await recomputeProviderStats(db);
  log(`Done: ${pros.length} providers, ${custs.length} customers, ${jobCount} jobs.`);
  return { providers: pros.length, customers: custs.length, jobs: jobCount };
}
