# Ev Hesap

A mobile-first progressive web app for housemates to record shared expenses, see who owes whom and close out a settlement period.

**Status:** Deployed PWA · in development · **Stack:** Next.js · TypeScript · Supabase Auth and PostgreSQL

[Open Ev Hesap](https://ev-harcama-takip.vercel.app/) · [Quality workflow](./.github/workflows/quality.yml)

## What it does

- Creates households with invitation codes and records expenses, member shares and direct repayments.
- Explains open balances and archives expenses and repayments together when a period is closed.
- Supports Google sign-in, installable PWA behavior, optional household Telegram notifications and per-account appearance preferences.

## Getting started

Use Node.js and npm. Copy [`.env.example`](./.env.example) to `.env.local`, fill in the Supabase URL and publishable key, and apply the [migrations](./supabase/migrations/) in order.

```sh
npm ci
npm run dev
```

Enable Google in Supabase Auth and configure its Google OAuth client using the callback shown in the Supabase dashboard. Allow `http://localhost:3000/auth/callback` for local development and `https://ev-harcama-takip.vercel.app/auth/callback` for production. Use `https://ev-harcama-takip.vercel.app` as the production Site URL and browser origin. Preserve manual account linking while migrating existing anonymous households. Without Supabase configuration, Google sign-in and new households are unavailable.

## Project structure

- [`src/app/`](./src/app/) contains the dashboard, settlement, settings and admin pages.
- [`src/lib/`](./src/lib/) contains calculations, authentication utilities and Telegram integration.
- [`supabase/migrations/`](./supabase/migrations/) contains the database schema, preferences and access policies.

## Validation

```sh
npm test
npm run lint
npm run build
```

See the [testing guide](./docs/testing.md) for manual PWA, authentication and end-to-end checks.

## Scope and limitations

Shared household data relies on Supabase Auth and row-level security. Offline shared writes are outside the current PWA scope. The short `evhesap.vercel.app` address redirects to the canonical production origin so OAuth state and browser storage stay on one origin.

## Documentation

- [Product](./PRODUCT.md)
- [Testing](./docs/testing.md)
- [Telegram setup](./docs/telegram.md)
- [Admin access](./docs/admin-panel.md)
- [Feature roadmap](./FEATURE_ROADMAP.md)
