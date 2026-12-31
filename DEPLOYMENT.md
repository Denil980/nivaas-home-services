# Nivaas deployment notes

## Local verification

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Install dependencies with `npm ci`.
3. Apply the Drizzle schema with `npx drizzle-kit push`.
4. Load development catalog data with `npx tsx src/db/seed.ts`.
5. Run the production checks:

   - `npx next typegen`
   - `npx tsc --noEmit`
   - `npm run build`

## Vercel

The project is a Next.js App Router application. Vercel detects the framework; `vercel.json` supplies the build command and security headers. Do not set a static `outputDirectory` for Next.js.

Required project environment variables:

- `DATABASE_URL`
- `NEXT_PUBLIC_SITE_URL`
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` only when online payments are approved
- `RAZORPAY_WEBHOOK_SECRET` when webhooks are configured

Deployment credentials must come from the secure runtime environment:

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

Never commit these values or prefix them with `NEXT_PUBLIC_`. A production URL should only be reported after `vercel deploy --prod` succeeds and the deployed health endpoint returns successfully.

## Current payment behaviour

Online payment is disabled by default. Cash after service is available. Enabling online payments requires valid Razorpay credentials and a server-side order/signature verification implementation; a browser success callback must never mark a booking as paid.

## Seed data

`src/db/seed.ts` is development-only data. It truncates and recreates the catalog, locations, slots, demo accounts and sample verified reviews. Do not run it against a production database.
