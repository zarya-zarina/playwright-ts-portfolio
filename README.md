# Playwright TypeScript Portfolio

[![Smoke & API Gate](https://github.com/zarya-zarina/playwright-ts-portfolio/actions/workflows/smoke.yml/badge.svg)](https://github.com/zarya-zarina/playwright-ts-portfolio/actions/workflows/smoke.yml)
[![Live QA Dashboard](https://img.shields.io/badge/Live_QA_Dashboard-GitHub_Pages-0f766e?style=flat&logo=githubpages&logoColor=white)](https://zarya-zarina.github.io/playwright-ts-portfolio/)

**Zara Zsembery** · QA Manager & Automation Engineer — Playwright, TypeScript, CI/CD, API/SQL, Shift-Left QA  
[LinkedIn](https://www.linkedin.com/in/zarazsem) · [GitHub](https://github.com/zarya-zarina) · [Email](mailto:zarazsem@gmail.com)

End-to-end UI, REST API, RBAC/IDOR security, hybrid API+UI, and network-mocking test automation framework built with **Playwright** and **TypeScript**, targeting the open-source [Practice Software Testing (Toolshop)](https://github.com/testsmith-io/practice-software-testing) e-commerce application.

## Highlights

- **Architecture:** Strict TypeScript, Page Object Model (`pages/`), custom Playwright fixtures (`fixtures/base.fixture.ts`), and a typed REST API client (`utils/apiClient.ts`).
- **Auth Reuse & Sharding:** One-time UI login in `tests/setup/auth.setup.ts` persisted via `storageState` across 4 browser projects, paired with 2-shard CI execution.
- **Cross-Browser & Mobile:** `chromium`, `firefox`, `webkit`, and `mobile-chrome` (Pixel 5), plus a standalone `api` project (53 total executions across 20 unique specs).
- **Deterministic CI:** GitHub Actions self-hosts the Toolshop Docker stack via a reusable composite action (`.github/actions/start-toolshop`) for isolated, freshly seeded runs without public-site rate limits or bot challenges.
- **Live QA Dashboard:** Automated GitHub Pages reporting dashboard (**[Live QA Dashboard](https://zarya-zarina.github.io/playwright-ts-portfolio/)**) providing real-time visibility into pass rates, CI quality gates, cross-browser coverage, and spec-level execution metrics.

## Live QA Dashboard

**[Open Live QA Dashboard → https://zarya-zarina.github.io/playwright-ts-portfolio/](https://zarya-zarina.github.io/playwright-ts-portfolio/)**

This repository automatically publishes a static QA reporting dashboard to **GitHub Pages**, giving engineering leads, reviewers, and stakeholders immediate visibility into test coverage, suite health, and CI results without downloading workflow artifacts:

- **Executive Summary & Reviewer Quick Links:** Displays overall pass rate, execution totals, runtime metrics, and direct links to the source repository, latest Playwright HTML test report, and architecture documentation.
- **Test Strategy & Architecture Rationale:** Documents CI quality gates (Smoke PR vs. Nightly Regression), retry/flakiness policies, and key engineering trade-offs with direct links to the underlying implementation files.
- **Suite Health & Cross-Browser Matrix:** Breaks down pass rates and durations by suite and target project (`api`, `chromium`, `firefox`, `webkit`, `mobile-chrome`).
- **Interactive Spec Explorer:** Filter executions by browser project, tag (`@smoke`, `@security`, `@hybrid`, `@mock`, etc.), or status, and search across spec titles and source files.
- **Theme Support:** Supports Light and Dark modes by default (with an optional alternate Rainbow theme toggle in the header).
- **CI-Driven Publishing:** Updates automatically on push to `main` via [deploy-pages.yml](.github/workflows/deploy-pages.yml), while [nightly-regression.yml](.github/workflows/nightly-regression.yml) publishes live cross-browser run data alongside the merged Playwright HTML report at `./report/`.

Run it locally anytime with `npm run dashboard:preview` (serves at `http://localhost:4173`), or refresh dashboard data from your latest local Playwright run with `npm run dashboard:data`.

## Architecture & Test Strategy

### Engineering Decisions & Trade-Offs

- **Why self-hosted Docker (`.github/actions/start-toolshop`)?** Eliminates third-party flakiness, rate limits, bot challenges, and shared-state collisions in CI. *Trade-off:* ~3 minutes of container startup per job in exchange for 100% deterministic, freshly seeded runs.
- **Why RBAC & IDOR tests (`tests/api/auth-rbac.api.spec.ts`)?** Validates authorization boundaries (`401` unauthenticated, `403` customer, `200` admin) and cross-user invoice isolation—critical for compliance-heavy domains where UI-only checks miss broken object-level access controls.
- **Why `storageState` + parallel sharding (`tests/setup/auth.setup.ts`, `nightly-regression.yml`)?** Authenticates once instead of repeating 44 UI logins across browser projects, and splits nightly execution across 2 shards—cutting GitHub Actions Playwright test execution from **58s unsharded to 37s sharded (~36% faster)** while scaling linearly as coverage grows.
- **Why POM + Custom Fixtures (`pages/`, `fixtures/base.fixture.ts`)?** Centralizes `data-test` locators so DOM updates stay isolated to one layer, removes boilerplate, and guarantees API teardown in `finally` blocks for hybrid specs.
- **Why network mocking (`tests/ui/network-mocking.spec.ts`)?** Uses `page.route()` to validate empty-state UX and graceful HTTP `500` recovery without destabilizing backend services.

### Flakiness, Retry & Triage Policy

Configured in [playwright.config.ts](playwright.config.ts):

- **CI-Only Retries (`retries: process.env.CI ? 2 : 0`):** Keeps local runs strict so defects surface immediately during authoring, while absorbing transient CI runner hiccups and flagging retried passes as flaky.
- **Strict Merge Hygiene (`forbidOnly: !!process.env.CI`):** Fails CI automatically if a `test.only` is left in a branch.
- **Deterministic Workers (`workers: process.env.CI ? 1 : undefined`):** Avoids shared-state contention per CI shard while preserving full parallelism locally.
- **Targeted Failure Evidence (`trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`):** Captures full Playwright traces and screenshots automatically when a failure or retry occurs without slowing down passing runs.

### Smoke vs. Nightly Gate Split

| Gate | Workflow | Trigger | Scope | Observed CI Timing |
|---|---|---|---|---|
| **PR / Push Gate** | [smoke.yml](.github/workflows/smoke.yml) | Push & PR to `main` | `tsc --noEmit`, full `api` + RBAC/IDOR suite, Chromium `@smoke` | ~7s test runtime (~3m 43s total with Docker) |
| **Nightly Regression** | [nightly-regression.yml](.github/workflows/nightly-regression.yml) | Daily 06:00 UTC + manual | Full matrix across 5 projects (53 executions) on 2 parallel shards + merged HTML report published to Pages | 23s / 37s shard test runtime (~5m 49s wall clock) |
| **On-Demand Targeted Run** | [manual-run.yml](.github/workflows/manual-run.yml) | `workflow_dispatch` | Parameterized `suite` (`smoke`, `regression`, `api`, `security`, `all`) and `browser` (`chromium`, `firefox`, `webkit`, `mobile-chrome`, `all`) | Varies by selection |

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
├── dashboard/                    # GitHub Pages QA reporting dashboard (HTML/CSS/JS, theme assets, CI data)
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
