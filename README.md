# Handly — local services marketplace

Handly connects homeowners with verified local pros (cleaners, plumbers, electricians, handymen and more) in Leeds, Manchester and Birmingham. Customers book fixed-price services or post a job and compare quotes; pros get matched to jobs in their area and are paid after each job; admins verify pros, resolve disputes and run payouts.

## Try it

On the log in page, use **Quick sign-in** to jump straight into any of the three roles:

| Role | Account | What to try |
| --- | --- | --- |
| Customer | Sarah Khan, Leeds | Compare 3 quotes for a painting job, confirm a finished boiler repair and review it, book a clean, chat with a pro |
| Provider | Patel Plumbing & Heating | Quote on new requests, start and finish a booked job, check earnings and the calendar |
| Admin | Handly operations | Approve or reject 6 pros in the verification queue, resolve 2 open disputes, run payouts |

Test card for checkout: `4242 4242 4242 4242`, any future expiry, any CVC. `4000 0000 0000 0002` shows a declined card.

The showcase data resets every night, so every visitor starts from the same state.

## Features

**Customers:** postcode + radius search with list and map views, filters (insured, rating, price, free on a date), provider profiles with reviews by quality, punctuality and value; instant booking against the pro's real availability; post a job with category-specific questions and photos; side-by-side quote comparison; checkout in full or with a 30% deposit; job timeline with live chat and photo messages; mark complete, cancel with refund, or open a dispute; reviews; saved pros and searches; receipts; referral credit.

**Pros:** five-step onboarding with ID and insurance upload; request inbox with live take-home after commission; job workflow (start, finish, answer disputes); month calendar; weekly hours and days off; services and prices editor; review replies; earnings with CSV export; Basic/Pro plans with different commission.

**Admins:** marketplace overview (GMV, revenue, take rate, trends, jobs by status); verification queue with document viewer; dispute resolution with full, partial or release outcomes; job search with manual refunds; user suspension; weekly payout run; category question editor that drives the post-a-job form; commission, fees and deposit settings; reports by month, category and city with CSV exports.

## Money flow

1. Customer pays the job price plus a service fee (or a 30% deposit). The payment is **held**.
2. The pro finishes the job. The customer confirms, or the payment releases automatically after 72 hours.
3. Handly keeps its commission (15% Basic, 10% Pro) and schedules the rest as a payout for the next Monday.
4. Disputes freeze the payment until an admin refunds, part-refunds or releases it.

Payments go through the `PaymentProvider` interface in `src/lib/payments.ts`. The built-in processor validates cards and simulates charges, refunds and transfers so the platform runs without third-party keys. Swapping in Stripe Connect means implementing that interface with PaymentIntents (`application_fee_amount`), transfers on release, and refunds — no changes to the pages or job logic.

## Tech

- Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS
- Postgres with Drizzle ORM (Neon on Vercel, local Postgres in development)
- Signed-cookie sessions with role-based route protection
- Leaflet + OpenStreetMap maps, UK postcode lookup via postcodes.io with a built-in fallback table
- Vercel Blob for uploads when connected (database fallback otherwise)
- Chat via short polling, notifications centre for every event
- Vercel Cron for auto-release and the nightly data reset

## Run locally

```bash
pnpm install
cp .env.example .env.local   # add DATABASE_URL and AUTH_SECRET
pnpm db:push                 # create tables
pnpm seed                    # 40 pros, 60 customers, 150 jobs, 120 reviews
pnpm dev
```

## Deploy on Vercel

1. Import the repo as a Vercel project.
2. In the project's **Storage** tab, create a Postgres (Neon) database and a Blob store, and connect both to the project.
3. Add `AUTH_SECRET` (any long random string) and `CRON_SECRET` in Environment Variables.
4. Deploy. The build creates the tables and seeds an empty database automatically.

Set `RESEED_DAILY=false` to keep data between days instead of resetting it.
