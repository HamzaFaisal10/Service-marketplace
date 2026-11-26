import {
  pgTable,
  pgEnum,
  text,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  serial,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const roleEnum = pgEnum("role", ["customer", "provider", "admin"]);
export const verificationEnum = pgEnum("verification_status", ["draft", "pending", "approved", "rejected"]);
export const planEnum = pgEnum("plan", ["basic", "pro"]);
export const jobTypeEnum = pgEnum("job_type", ["instant", "quote"]);
export const jobStatusEnum = pgEnum("job_status", [
  "requested",
  "quoted",
  "accepted",
  "paid",
  "in_progress",
  "completed",
  "payout_released",
  "reviewed",
  "declined",
  "cancelled",
  "disputed",
  "refunded",
]);
export const quoteStatusEnum = pgEnum("quote_status", ["pending", "accepted", "declined", "withdrawn", "expired"]);
export const paymentStatusEnum = pgEnum("payment_status", ["held", "released", "refunded", "partially_refunded"]);
export const payoutStatusEnum = pgEnum("payout_status", ["scheduled", "paid"]);
export const disputeStatusEnum = pgEnum("dispute_status", ["open", "resolved"]);

export type FieldDef = {
  key: string;
  label: string;
  type: "select" | "text" | "number";
  options?: string[];
  required?: boolean;
};

export type ServiceOptions = {
  tiers?: { label: string; price: number }[];
  addons?: { label: string; price: number }[];
};

export const users = pgTable("users", {
  id: id(),
  role: roleEnum("role").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  avatarHue: integer("avatar_hue").notNull().default(160),
  phone: text("phone"),
  postcode: text("postcode"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  city: text("city"),
  emailVerified: boolean("email_verified").notNull().default(true),
  referralCode: text("referral_code"),
  creditPence: integer("credit_pence").notNull().default(0),
  cardLast4: text("card_last4"),
  suspended: boolean("suspended").notNull().default(false),
  createdAt: created(),
});

export const providers = pgTable("providers", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  businessName: text("business_name").notNull(),
  bio: text("bio").notNull().default(""),
  businessType: text("business_type").notNull().default("Sole trader"),
  yearsTrading: integer("years_trading").notNull().default(1),
  serviceRadiusKm: integer("service_radius_km").notNull().default(10),
  basePostcode: text("base_postcode"),
  area: text("area"),
  city: text("city"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  verificationStatus: verificationEnum("verification_status").notNull().default("draft"),
  rejectionNote: text("rejection_note"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  plan: planEnum("plan").notNull().default("basic"),
  planRenewsAt: timestamp("plan_renews_at", { withTimezone: true }),
  payoutConnected: boolean("payout_connected").notNull().default(false),
  payoutBank: text("payout_bank"),
  insured: boolean("insured").notNull().default(false),
  accreditation: text("accreditation"),
  ratingAvg: doublePrecision("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  jobsCompleted: integer("jobs_completed").notNull().default(0),
  responseMins: integer("response_mins"),
  hue: integer("hue").notNull().default(160),
  gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
  onboardingStep: integer("onboarding_step").notNull().default(1),
  createdAt: created(),
});

export const verificationDocs = pgTable("verification_docs", {
  id: id(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  type: text("type").$type<"id" | "insurance" | "certificate">().notNull(),
  fileName: text("file_name").notNull(),
  url: text("url").notNull(),
  sizeKb: integer("size_kb").notNull().default(0),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  uploadedAt: created(),
});

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  description: text("description").notNull().default(""),
  fieldSchema: jsonb("field_schema").$type<FieldDef[]>().notNull().default([]),
  priceHint: text("price_hint").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const providerCategories = pgTable(
  "provider_categories",
  {
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.userId, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.providerId, t.categoryId] })],
);

export const services = pgTable("services", {
  id: id(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  priceFrom: integer("price_from").notNull(),
  unit: text("unit").$type<"fixed" | "hour" | "callout" | "quote">().notNull(),
  minimum: integer("minimum").notNull().default(1),
  durationMins: integer("duration_mins").notNull().default(120),
  options: jsonb("options").$type<ServiceOptions>().notNull().default({}),
  active: boolean("active").notNull().default(true),
});

export const availability = pgTable("availability", {
  id: id(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(),
  startMin: integer("start_min").notNull(),
  endMin: integer("end_min").notNull(),
});

export const timeOff = pgTable("time_off", {
  id: id(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  date: text("date").notNull(),
  note: text("note"),
});

export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    number: serial("number").notNull(),
    customerId: text("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerId: text("provider_id").references(() => providers.userId, { onDelete: "set null" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
    type: jobTypeEnum("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    details: jsonb("details").$type<Record<string, string>>().notNull().default({}),
    lineItems: jsonb("line_items").$type<{ label: string; amount: number }[]>().notNull().default([]),
    photos: jsonb("photos").$type<string[]>().notNull().default([]),
    address: text("address").notNull().default(""),
    postcode: text("postcode").notNull(),
    area: text("area"),
    city: text("city"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    preferredDate: text("preferred_date"),
    budgetMin: integer("budget_min"),
    budgetMax: integer("budget_max"),
    amount: integer("amount"),
    serviceFee: integer("service_fee").notNull().default(0),
    commissionRate: doublePrecision("commission_rate"),
    payMode: text("pay_mode").$type<"full" | "deposit">(),
    status: jobStatusEnum("status").notNull(),
    statusBeforeDispute: jobStatusEnum("status_before_dispute"),
    createdAt: created(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    providerFinishedAt: timestamp("provider_finished_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [index("jobs_customer_idx").on(t.customerId), index("jobs_provider_idx").on(t.providerId)],
);

export const jobInvites = pgTable(
  "job_invites",
  {
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.userId, { onDelete: "cascade" }),
    dismissed: boolean("dismissed").notNull().default(false),
    createdAt: created(),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.providerId] })],
);

export const quotes = pgTable("quotes", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  message: text("message").notNull().default(""),
  availableFrom: text("available_from"),
  validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
  status: quoteStatusEnum("status").notNull().default("pending"),
  createdAt: created(),
});

export const payments = pgTable("payments", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"full" | "deposit" | "balance">().notNull(),
  amount: integer("amount").notNull(),
  platformFee: integer("platform_fee").notNull().default(0),
  serviceFee: integer("service_fee").notNull().default(0),
  cardBrand: text("card_brand").notNull().default("Visa"),
  cardLast4: text("card_last4").notNull(),
  reference: text("reference").notNull(),
  status: paymentStatusEnum("status").notNull().default("held"),
  refundedAmount: integer("refunded_amount").notNull().default(0),
  createdAt: created(),
});

export const payouts = pgTable("payouts", {
  id: id(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  jobId: text("job_id").references(() => jobs.id, { onDelete: "set null" }),
  amount: integer("amount").notNull(),
  status: payoutStatusEnum("status").notNull().default("scheduled"),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: created(),
});

export const refunds = pgTable("refunds", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(),
  createdBy: text("created_by"),
  createdAt: created(),
});

export const messages = pgTable(
  "messages",
  {
    id: id(),
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    senderId: text("sender_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull().default(""),
    imageUrl: text("image_url"),
    system: boolean("system").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [index("messages_job_idx").on(t.jobId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    href: text("href"),
    emailSubject: text("email_subject"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const reviews = pgTable("reviews", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .unique()
    .references(() => jobs.id, { onDelete: "cascade" }),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.userId, { onDelete: "cascade" }),
  customerId: text("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  quality: integer("quality").notNull(),
  punctuality: integer("punctuality").notNull(),
  value: integer("value").notNull(),
  text: text("text").notNull(),
  photos: jsonb("photos").$type<string[]>().notNull().default([]),
  providerReply: text("provider_reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
  createdAt: created(),
});

export const disputes = pgTable("disputes", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  openedBy: text("opened_by")
    .notNull()
    .references(() => users.id),
  reason: text("reason").notNull(),
  details: text("details").notNull(),
  evidence: jsonb("evidence").$type<string[]>().notNull().default([]),
  providerResponse: text("provider_response"),
  status: disputeStatusEnum("status").notNull().default("open"),
  resolution: text("resolution").$type<"refund" | "partial" | "release">(),
  refundAmount: integer("refund_amount"),
  resolutionNote: text("resolution_note"),
  resolvedBy: text("resolved_by"),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: created(),
});

export const favorites = pgTable(
  "favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.userId, { onDelete: "cascade" }),
    createdAt: created(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.providerId] })],
);

export const savedSearches = pgTable("saved_searches", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  query: text("query").notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: created(),
});

export const passwordResets = pgTable("password_resets", {
  token: text("token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

export type User = typeof users.$inferSelect;
export type Provider = typeof providers.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type JobStatus = (typeof jobStatusEnum.enumValues)[number];
