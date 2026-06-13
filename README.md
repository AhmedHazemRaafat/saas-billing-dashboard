# SaaS Billing Dashboard

A production-ready multi-tenant SaaS billing dashboard built with Next.js 14, Prisma, Stripe, and NextAuth.js.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), React, Tailwind CSS, shadcn/ui, Recharts |
| Backend | Next.js API Routes (Node.js runtime) |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js v5 (JWT, role-based access) |
| Payments | Stripe (subscriptions, webhooks, invoices) |
| Email | Resend |
| Deployment | Vercel |

## Features

- **Auth** — Register, login, logout, password reset via email
- **Multi-tenancy** — Organizations with fully isolated data per org
- **Subscriptions** — Free, Pro ($29/mo), Enterprise ($99/mo) with Stripe billing
- **Billing portal** — Upgrade, downgrade, cancel, invoice history
- **Usage tracking** — Projects and API calls with plan limit enforcement
- **Admin dashboard** — MRR chart, active subscriptions, churn rate, recent signups
- **GDPR** — Data export and account deletion endpoints
- **Emails** — Welcome, payment failed, subscription cancelled

## Project Structure

```
├── app/
│   ├── (auth)/             # Login, register, password reset
│   ├── (dashboard)/        # Dashboard, billing, settings
│   ├── admin/              # Platform admin analytics
│   └── api/
│       ├── auth/           # NextAuth + register/reset
│       ├── billing/        # Stripe checkout, portal, cancel
│       ├── projects/       # Project CRUD with limits
│       ├── usage/          # Usage tracking
│       ├── admin/          # Admin stats API
│       ├── gdpr/           # Export & delete
│       └── webhooks/       # Stripe webhooks
├── components/             # UI components
├── lib/                    # Shared utilities
└── prisma/                 # Schema & seed
```

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Stripe account (test mode)
- Resend account (optional for emails)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your credentials

# 3. Push schema & seed plans (+ optional admin user)
npm run db:push
npm run db:seed

# 4. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Create a platform admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run `npm run db:seed`. Sign in and visit `/admin`.

## API Reference

### Auth

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/auth/register` | Create user + org + free subscription |
| `POST` | `/api/auth/forgot-password` | Send password reset email |
| `POST` | `/api/auth/reset-password` | Reset password with token |
| `*` | `/api/auth/[...nextauth]` | NextAuth handlers |

### Billing

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/billing/checkout` | Stripe Checkout or plan switch |
| `POST` | `/api/billing/portal` | Stripe Customer Portal |
| `GET` | `/api/billing/subscription` | Current subscription + plans |
| `GET` | `/api/billing/invoices` | Invoice history |
| `POST` | `/api/billing/cancel` | Cancel subscription |
| `POST` | `/api/billing/resume` | Resume pending cancellation |
| `POST` | `/api/webhooks/stripe` | Stripe webhook handler |

### Usage & Projects

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/projects` | List org projects |
| `POST` | `/api/projects` | Create project (enforces plan limit) |
| `DELETE` | `/api/projects/[id]` | Delete project |
| `GET` | `/api/usage` | Usage summary vs plan limits |
| `POST` | `/api/usage` | Track API call usage |

### Admin & GDPR

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/admin/stats` | Platform analytics (ADMIN only) |
| `GET` | `/api/gdpr/export` | Download user data as JSON |
| `DELETE` | `/api/gdpr/delete` | Permanently delete account |

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Browser   │────▶│  Next.js App │────▶│  PostgreSQL │
│  (React UI) │     │  API Routes  │     │   (Prisma)  │
└─────────────┘     └──────┬───────┘     └─────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         ┌────────┐  ┌──────────┐  ┌────────┐
         │ Stripe │  │  Resend  │  │NextAuth│
         └────────┘  └──────────┘  └────────┘
```

**Multi-tenancy:** All queries are scoped by `organizationId` from the JWT session.

**Plan limits:**

| Plan | Price | Users | Projects |
|------|-------|-------|----------|
| Free | $0 | 1 | 5 |
| Pro | $29/mo | 10 | Unlimited |
| Enterprise | $99/mo | Unlimited | Unlimited |

## Stripe Setup

1. Create two products in [Stripe Dashboard](https://dashboard.stripe.com/products):
   - **Pro** — $29/month recurring
   - **Enterprise** — $99/month recurring
2. Copy price IDs to `.env` as `STRIPE_PRICE_PRO` and `STRIPE_PRICE_ENTERPRISE`
3. Re-run `npm run db:seed` to sync price IDs to the database
4. Forward webhooks locally:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET`.

## Vercel Deployment

### 1. Prepare the repository

Push your code to GitHub.

### 2. Create a Vercel project

1. Go to [vercel.com/new](https://vercel.com/new) and import the repository
2. Framework preset: **Next.js**
3. Build command: `prisma generate && next build`
4. Install command: `npm install`

### 3. Provision PostgreSQL

Use [Neon](https://neon.tech), [Supabase](https://supabase.com), or Vercel Postgres from the Marketplace. Copy the connection string.

### 4. Environment variables

Add all variables from `.env.example` to Vercel (Production + Preview):

| Variable | Notes |
|----------|-------|
| `DATABASE_URL` | Postgres connection string |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://your-domain.vercel.app` |
| `NEXT_PUBLIC_APP_URL` | Same as above |
| `STRIPE_SECRET_KEY` | Live or test key |
| `STRIPE_WEBHOOK_SECRET` | From Stripe webhook endpoint |
| `STRIPE_PRICE_PRO` | Stripe price ID |
| `STRIPE_PRICE_ENTERPRISE` | Stripe price ID |
| `RESEND_API_KEY` | For transactional email |
| `EMAIL_FROM` | Verified sender domain |

### 5. Database migration

After first deploy, run against production:

```bash
npx prisma db push
npm run db:seed
```

Or add a one-time Vercel deploy hook / CI step with `prisma migrate deploy`.

### 6. Stripe production webhook

In Stripe Dashboard → Webhooks → Add endpoint:

```
https://your-domain.vercel.app/api/webhooks/stripe
```

Events to subscribe:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

### 7. Verify

1. Register a new account at `/register`
2. Create projects on `/dashboard` (test Free plan limit of 5)
3. Upgrade via `/billing`
4. Check Stripe webhook logs for successful delivery

## Environment Variables

See [`.env.example`](.env.example) for the full list.

## License

MIT
