# Playwright TypeScript Portfolio

[![Smoke & API Gate](https://github.com/zarya-zarina/playwright-ts-portfolio/actions/workflows/smoke.yml/badge.svg)](https://github.com/zarya-zarina/playwright-ts-portfolio/actions/workflows/smoke.yml)
[![Live QA Dashboard](https://img.shields.io/badge/Live_Dashboard-GitHub_Pages-ff2ea6?style=flat&logo=githubpages&logoColor=white)](https://zarya-zarina.github.io/playwright-ts-portfolio/)

End-to-end UI, REST API, security, hybrid, and network-mocking test automation framework built with **Playwright** and **TypeScript**, targeting the open-source [Practice Software Testing (Toolshop)](https://github.com/testsmith-io/practice-software-testing) e-commerce application.

## Highlights

- **Architecture:** Strict TypeScript, Page Object Model (`pages/`), custom Playwright fixtures (`fixtures/base.fixture.ts`), and a typed REST API client (`utils/apiClient.ts`).
- **Auth Reuse:** One-time UI login in `tests/setup/auth.setup.ts` persisted via `storageState` for authenticated browser projects.
- **Cross-Browser & Mobile:** `chromium`, `firefox`, `webkit`, and `mobile-chrome` (Pixel 5), plus a standalone `api` project.
- **Deterministic CI:** GitHub Actions self-hosts the Toolshop Docker stack via a reusable composite action (`.github/actions/start-toolshop`) for isolated, freshly seeded runs without public-site rate limits or bot challenges.
- **Live QA Dashboard:** Custom Lisa Frank–inspired GitHub Pages dashboard (**[Playwright Rainbow HQ](https://zarya-zarina.github.io/playwright-ts-portfolio/)**) that tracks suite health, cross-browser coverage, and spec runs automatically.

## Live QA Dashboard

**[Explore Playwright Rainbow HQ → https://zarya-zarina.github.io/playwright-ts-portfolio/](https://zarya-zarina.github.io/playwright-ts-portfolio/)**

This repo publishes a custom static QA dashboard to **GitHub Pages** to make test coverage, suite health, and CI results easy to browse without downloading workflow artifacts:

- **Light & Dark Themes:** Switch between **Pastel** (rainbow waves) and **Neon** (glowing hearts & stars), plus a toggleable **Sparkles** overlay and cursor trail.
- **Suite Health & Framework Sticker Board:** At-a-glance pass bars for every test suite alongside interactive die-cut vinyl stickers linking straight to the repo's POMs, fixtures, typed API client, auth setup, and Docker CI config.
- **Cross-Browser Matrix & Interactive Spec Explorer:** Click any target project (`api`, `chromium`, `firefox`, `webkit`, `mobile-chrome`), filter by tag (`@smoke`, `@security`, `@hybrid`, `@mock`, etc.) or status, and search across specs and files.
- **Manual Run Shortcut:** Built-in CTA buttons jump straight to the [Manual Test Run](.github/workflows/manual-run.yml) GitHub Actions workflow.
- **Auto-Updated by CI:** Pushing new specs or UI tweaks to `main` refreshes and redeploys the page via [deploy-pages.yml](.github/workflows/deploy-pages.yml), while [nightly-regression.yml](.github/workflows/nightly-regression.yml) publishes live cross-browser results and the full hosted Playwright HTML report.

Run it locally anytime with `npm run dashboard:preview` (serves at `http://localhost:4173`), or refresh dashboard data from your latest local Playwright run with `npm run dashboard:data`.

## Test Coverage

| Suite | File | What It Verifies | Tags |
|---|---|---|---|
| **API Auth & RBAC** | `tests/api/auth-rbac.api.spec.ts` | JWT login, 401/403/200 role enforcement, cross-user invoice IDOR isolation | `@api`, `@security`, `@smoke`, `@regression` |
| **API Catalog & Cart** | `tests/api/products.api.spec.ts` | Product schema/pagination, search filtering, 404 handling, cart CRUD + teardown | `@api`, `@smoke`, `@regression` |
| **UI Auth** | `tests/ui/login.spec.ts` | Valid login, invalid credentials error, empty-form validation | `@auth`, `@smoke`, `@regression` |
| **UI Catalog** | `tests/ui/catalog.spec.ts` | Product listing, search/reset, price sorting, product detail navigation | `@catalog`, `@smoke`, `@regression` |
| **UI Checkout** | `tests/ui/checkout.spec.ts` | Authenticated add-to-cart through billing, payment, and invoice confirmation | `@checkout`, `@smoke`, `@regression` |
| **Hybrid API + UI** | `tests/ui/favorites-hybrid.spec.ts` | Seeds favorite via API, asserts in UI, cleans up via API in `finally` | `@hybrid`, `@smoke`, `@regression` |
| **Network Mocking** | `tests/ui/network-mocking.spec.ts` | Empty-state rendering and graceful 500 error handling via `page.route()` | `@mock`, `@regression` |

## Project Structure

```text
├── .github/
│   ├── actions/start-toolshop/   # Composite action to boot & seed Toolshop via Docker
│   └── workflows/                # smoke.yml, nightly-regression.yml, manual-run.yml, deploy-pages.yml
├── config/env.ts                 # Typed environment loader & secret validation
├── dashboard/                    # GitHub Pages QA dashboard (HTML/CSS/JS, theme assets, generated data)
├── fixtures/base.fixture.ts      # Shared POM and API client fixtures
├── pages/                        # Page Object Models (Login, Catalog, Product, Checkout, Favorites)
├── scripts/                      # Dashboard data generator (JSON report / spec scanner) & local preview server
├── tests/
│   ├── setup/                    # storageState authentication setup
│   ├── api/                      # REST API & RBAC/IDOR security specs
│   └── ui/                       # E2E, hybrid, and network-mocking specs
└── utils/apiClient.ts            # Typed wrapper around Playwright APIRequestContext
```

## Quick Start

```bash
npm ci
npx playwright install --with-deps
cp .env.example .env   # Fill in CUSTOMER_PASSWORD, CUSTOMER2_PASSWORD, ADMIN_PASSWORD
```

Run tests locally (defaults to `https://practicesoftwaretesting.com`, or set `BASE_URL` / `API_BASE_URL` in `.env` for a local Docker instance):

```bash
npm run typecheck        # TypeScript check
npm run test:smoke       # @smoke suite
npm run test:api         # API & security suite
npm run test:regression  # Full @regression suite
npm test                 # All projects and suites
npm run report            # Open HTML report
npm run dashboard:data    # Build dashboard JSON from playwright-report/results.json
npm run dashboard:preview # Preview the GitHub Pages QA dashboard locally at http://localhost:4173
```

## CI/CD Pipelines

- **[Deploy Dashboard to GitHub Pages](.github/workflows/deploy-pages.yml):** Publishes `dashboard/` to GitHub Pages whenever `dashboard/`, `tests/`, or the generator script updates on `main`.
- **[Smoke & API Gate](.github/workflows/smoke.yml):** Runs on push/PR to `main` — TypeScript check, full API suite, and Chromium `@smoke` tests.
- **[Nightly Regression](.github/workflows/nightly-regression.yml):** Runs daily at 06:00 UTC (and on demand) across 2 parallel shards for all browsers, merging blob reports into a single HTML artifact and publishing live results + the Playwright HTML report to GitHub Pages.
- **[Manual Test Run](.github/workflows/manual-run.yml):** Parameterized `workflow_dispatch` allowing selection of `suite` (`smoke`, `regression`, `api`, `security`, `all`) and `browser` (`chromium`, `firefox`, `webkit`, `mobile-chrome`, `all`).
