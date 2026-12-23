# KNOWLEDGE BASE — engineering-portfolio (kishanthorat.com)

A single, self-contained description of this project: what it is, how it is built, how
every part works, how it is deployed and verified, and what is honestly not done. Written
so that a person or an AI with no other context can understand the whole system from this
file alone.

**Current as of:** commit `06d00ef`, phase-log entry S19 (5 Oct 2026).
**Sources:** this file summarises the repository. Where it and the repository disagree, the
repository wins, in this order: `docs/MASTER_IMPLEMENTATION_DOSSIER.md` (product and
architecture) → `docs/PHASE_LOG.md` (what was actually built, append-only) → the code.

> This is an internal reference document. It is not built into the site. It contains no
> secrets, no credentials and no private contact details, and it must stay that way.

---

## Contents

1. [One-paragraph summary](#1-one-paragraph-summary)
2. [Current state at a glance](#2-current-state-at-a-glance)
3. [The idea behind the product](#3-the-idea-behind-the-product)
4. [The Truth Constitution — rules the build enforces](#4-the-truth-constitution--rules-the-build-enforces)
5. [Repository layout (the monorepo)](#5-repository-layout-the-monorepo)
6. [Technology stack](#6-technology-stack)
7. [System architecture](#7-system-architecture)
8. [Surface 1 — the static site (`apps/static`)](#8-surface-1--the-static-site-appsstatic)
9. [Surface 2 — the live surface (`apps/experience`)](#9-surface-2--the-live-surface-appsexperience)
10. [Surface 3 — the control plane (`services/api`)](#10-surface-3--the-control-plane-servicesapi)
11. [The five demonstrations](#11-the-five-demonstrations)
12. [Database design](#12-database-design)
13. [API reference](#13-api-reference)
14. [Live spine (WebSocket)](#14-live-spine-websocket)
15. [Security](#15-security)
16. [Images, fonts, icons, PDF and video](#16-images-fonts-icons-pdf-and-video)
17. [Compression, caching and performance](#17-compression-caching-and-performance)
18. [Cloudflare — everything used](#18-cloudflare--everything-used)
19. [Infrastructure and DevOps](#19-infrastructure-and-devops)
20. [CI/CD pipelines](#20-cicd-pipelines)
21. [Quality gates — what each one proves](#21-quality-gates--what-each-one-proves)
22. [Testing](#22-testing)
23. [Observability](#23-observability)
24. [Accessibility](#24-accessibility)
25. [How AI (Claude Code) was used to build it](#25-how-ai-claude-code-was-used-to-build-it)
26. [Project history](#26-project-history)
27. [Key engineering decisions and why](#27-key-engineering-decisions-and-why)
28. [Notable defects found and fixed](#28-notable-defects-found-and-fixed)
29. [Known limitations and open items](#29-known-limitations-and-open-items)
30. [Commands cheat-sheet](#30-commands-cheat-sheet)
31. [Glossary](#31-glossary)

---

## 1. One-paragraph summary

`engineering-portfolio` is the source of **kishanthorat.com**, the portfolio of Kishan
Thorat, a software engineer who designs, builds and operates multi-tenant SaaS platforms. It
is not a conventional portfolio. Because the engineer's real work is private (closed
repositories, a hospital deployment, client NDAs), the project builds a **small, real,
attackable multi-tenant system** that behaves the way those private systems behave, and lets
a visitor try to break it: cross-tenant reads, double-fired payment webhooks, duplicate
uploads, AI cost routing and rate limits. The repository is a monorepo with three parts: a
fast static site (Astro), a live demonstration surface (React), and a backend control plane
(Fastify + PostgreSQL with row-level security + Redis). Every published claim is checked by
CI gates that run against the built output. Production today serves the static site and a
**recorded-by-design** live surface; the backend is fully built and tested, and CI re-runs it
on every push, but it is not running publicly (see §2).

---

## 2. Current state at a glance

| Item | State (as of 5 Oct 2026) |
|---|---|
| Production URL | `https://kishanthorat.com` (origin set in `content/origin.json`) |
| Hosting | Cloudflare Workers static assets, deployed by Cloudflare Workers Builds on push to `main` |
| Static site (`/`, `/systems/`, `/about/`, …) | Live, fully gated, Lighthouse-enforced |
| Live surface (`/live/`) | Live, **recorded by design**: plays real captured exchanges, makes no backend calls |
| Control plane (`services/api`) | Built and tested (122 integration tests). **Not running in production** — owner decision in S16: GCP credits exhausted, no VM. Re-run on every push by CI |
| Ten-station 3D world (React Three Fiber) | Preserved at `/live/archive/` (unlisted, `noindex`) |
| Commits | 180 (first commit 3 Aug 2026) |
| Licence | MIT |

The LIVE code path (real tenant provisioning, WebSocket, receipts) still exists in the
experience app behind the `VITE_LIVE_BACKEND=on` build flag, so a future backend restores it
without a rewrite. The homepage's liveness probe likewise sits behind `PUBLIC_LIVE_BACKEND=on`.

---

## 3. The idea behind the product

### The problem
A skeptical CTO reads the CV, checks the public footprint, and finds it weak, because the
strongest work is private. Every portfolio answers this with claims, and claims transfer no
confidence.

### The answer
**"Where code must stay private, behaviour can be public."** Build a system that behaves like
the private systems, hand the visitor the controls, and let them verify it.

### The load-bearing rule
> *If a visual could be produced without the backend being real, it is decoration and it is
> wrong. If it can only be produced because something really happened, it is evidence.*

Corollaries used everywhere:
- **Motion is measurement** — packet speed is real latency, brightness is real load, a
  membrane flare is a real policy denial. An unmeasured value (`null`) is drawn as
  "not measured", never as zero or fast.
- **Liveness is never faked** — when the backend is down the surface says so.
- **The demo is labelled a demo** — never implies it is production.

### Audiences
1. **Technical hiring authority** (CTO / VP Eng, UK-focused) — served by the live surface.
2. **Recruiters** (90 seconds) — served by the static fast lane.
3. **AI screening agents** — served by a machine layer (`/llms.txt`, `/api/profile.json`,
   JSON-LD) that a CI gate proves cannot disagree with the human pages.

### The original experience design (dossier §2)
A five-beat arc — **Arrival → Recognition → Ownership → Confrontation → Consequence** — where
the visitor is provisioned a real tenant, attacks another tenant, is stopped (403), sees the
audit row of their own attempt, can "peel the membrane" to see the real RLS predicate and
query plan, and finally watches their tenant purge on a real TTL. Peak choreography: *slow,
stop, hold, resume*. This was fully built (P0–P8) and is preserved; the public surface has
since moved to the recorded "working drawing" (§9).

### The three real systems the portfolio represents
Published at case-study level only (CV wording, never beyond):

| System | Status | Stack (published) | Disclosed limitation (example) |
|---|---|---|---|
| Hospital housekeeping operations | In production at a NABH-accredited hospital (never named) | Node/Fastify, PostgreSQL/Prisma, GCP Compute Engine, Cloudflare R2, Docker Compose/Caddy, Vertex AI | No automated test suite (as of Jul 2026) |
| Digital menu platform | Live with subscription billing | Node/Fastify, PostgreSQL/Prisma, Razorpay, Cloudflare R2, Docker Compose/Caddy, Astro | Soft-delete purge date not enforced by any job (as of Jul 2026) |
| Electrical inspection platform | Pre-launch (Q3 2026) | Node/Fastify, PostgreSQL/Prisma, AWS EC2, Cloudflare R2, Docker Compose/Caddy, node:test | No production users; readiness audit not-ready (as of Jul 2026) |

The demo control plane is deliberately **not** listed among these systems anywhere
(`profile.json` has `systems.length === 3`, enforced by a gate).

---

## 4. The Truth Constitution — rules the build enforces

Twelve honesty principles (dossier §8), enforced by CI against **built output**:

1. Every published claim traces to the CV or a knowledge base.
2. Every number carries its date qualifier (e.g. "as of Jul 2026").
3. Every system discloses at least one honest limitation.
4. Unknown facts are unstated — never estimated, never placeholdered.
5. Banned words never ship (`content/banned.json`), for people and machines.
6. Engineer, never founder.
7. The hospital is never named; clients are never named.
8. Screenshots show demo tenants only.
9. No placeholder content ships.
10. Machine and human layers generate from one source and cannot disagree.
11. The demo is labelled a demo.
12. Liveness is never faked.

Meta-rule: **a rule may be moved to where the data model puts it; it may never be loosened.**
A gate is never weakened to make a build pass.

Missing facts are marked `<!-- OWNER-INPUT: … -->` and logged, never invented.

---

## 5. Repository layout (the monorepo)

npm workspaces (`apps/*`, `services/*`). One composed deployment artifact: the root `dist/`.

```
engineering-portfolio/
├── apps/
│   ├── static/            Astro 7 site → dist/            (fast lane, SEO, machine layer)
│   │   ├── src/pages/       routes: /, /systems/*, /about, /cv, /experience, /engineering,
│   │   │                    /404, /api/profile.json, /llms.txt, /robots.txt, /og/[slug].png,
│   │   │                    /dev/components (noindex gallery)
│   │   ├── src/content/     content collections: systems, decisions (12 ADR-style), evidence-chips (5),
│   │   │                    lessons (2), experience (roles)
│   │   ├── src/components/  Astro components; stage/ = the homepage station kit
│   │   │                    (Stage, Panel, Callout, Chip, Donut, Gauge, Sparkline, FlowDiagram,
│   │   │                    DecisionTree, Inspector, Feed, RankedList, StageTimeline, …);
│   │   │                    diagrams/ = SVG architecture diagrams per system
│   │   ├── src/config/      site.ts (identity), cv.ts, page-art.ts, visual-world.ts + manifests
│   │   ├── src/schemas/     zod schemas incl. constitution.ts (imports content/banned.json)
│   │   ├── src/scripts/     tiny inline client scripts (liveness, pointer, stage-motion, chapters, visual-world)
│   │   ├── src/styles/      hand-written CSS + tokens.css (design tokens)
│   │   └── public/          favicon set, fonts, cv.pdf, visual-world/ (70 optimised plate files)
│   └── experience/        React 19 + Vite app → dist/live/
│       ├── index.html       the "working drawing" (/live/)
│       ├── archive/         shell for the preserved 3D world (/live/archive/)
│       ├── src/drawing/     the drawing app: App, store, sheets/ (Isolation, Limits, Payments,
│       │                    Fraud, Ai, Incident), recorded.ts, demos.ts
│       ├── src/live/        api.ts (typed client), source.ts (live/replay), estate.ts,
│       │                    recorded-exchanges.json, recorded-session.json
│       ├── src/kit/ scenes/ world/ render/ beats/   the R3F ten-station world (archive)
│       └── src/content/copy.ts   every visitor-facing string → emitted as copy.json
├── services/
│   └── api/               Fastify control plane
│       ├── src/routes/      tenants, records, audit, demonstrations, demos, receipt, health, admin
│       ├── src/domain/      tenant, records, audit, budget, isolation, payments, fraud, ai, receipt
│       ├── src/db/          pool, withTenant, migrate + migrations/001–004 (.sql)
│       ├── src/live/        WebSocket gateway, pg NOTIFY listener, presence, pseudonyms, envelope (wire contract)
│       ├── src/plugins/     auth, errors
│       ├── src/worker/      TTL purge worker + advisory lock
│       ├── src/telemetry/   OpenTelemetry registration, correlation ids
│       ├── test/integration/  14 test files (node:test) against real Postgres/Redis
│       └── Dockerfile
├── infra/                 compose.yml (prod shape), compose.local.yml, compose.dev.yml,
│                          Caddyfile, otel-collector.yaml, .env.example
├── scripts/               truth gates + asset pipeline + verification harnesses (Node .mjs)
├── content/               banned.json, origin.json, print-contact.json (print-only)
├── docs/                  dossier, phase log, blueprint, handoff, maintenance runbook, this file
├── design-references/     ten approved visual reference images (specifications, not assets)
├── visual-world-masters/  57 MB PNG masters (never deployed)
├── .github/workflows/     ci.yml, api.yml, deploy-api.yml
├── wrangler.jsonc         Cloudflare deployment config (committed, not dashboard-only)
├── lighthouserc.json      Lighthouse CI thresholds
├── CLAUDE.md / AGENTS.md  standing contract for AI coding sessions
└── package.json           root scripts; workspaces
```

---

## 6. Technology stack

### Frontend — static site (`apps/static`)
| Concern | Choice |
|---|---|
| Framework | **Astro 7** (static output), TypeScript strict |
| Styling | Hand-written CSS, custom-property design tokens (`tokens.css`); Lightning CSS minification with explicit browser targets (Safari/iOS 16.4+) |
| Client JS | None bundled on most pages; a few small **inline** scripts (homepage ~3.7 KB gz total) |
| Fonts | Self-hosted variable woff2: **Inter** and **JetBrains Mono** (`@fontsource-variable/*`) |
| Sitemap | `@astrojs/sitemap` (filters `/dev/`; `/live/` excluded) |
| OG images | **Satori** (layout → vector glyphs) + **sharp** (rasterise), built at build time |
| Content | Astro content collections validated by zod schemas |

### Frontend — live surface (`apps/experience`)
| Concern | Choice |
|---|---|
| Framework | **React 19** + TypeScript strict (`exactOptionalPropertyTypes`) + **Vite 8** |
| State | **Zustand** |
| Public /live/ drawing | DOM + SVG, no WebGL, no animation library |
| Archived 3D world | **React Three Fiber 9**, **drei**, **three.js 0.185**, custom GLSL shaders, `@react-three/postprocessing` (bloom off by default), **GSAP** for the peak-beat choreography |
| Wire contract | Imports `services/api/src/live/envelope.ts` via `@contract` alias (single source) |

### Backend — control plane (`services/api`)
| Concern | Choice |
|---|---|
| Runtime | Node.js 24 (`.nvmrc`), ESM, TypeScript strict |
| HTTP | **Fastify 5**, `@fastify/rate-limit`, `@fastify/sensible`, `@fastify/websocket` (`@fastify/under-pressure` is declared in `package.json` but not registered anywhere in `src/`) |
| Database | **PostgreSQL 17** via `pg` directly (no ORM, by decision) with genuine **row-level security** |
| Cache / limits / presence | **Redis 7** via `ioredis` |
| Validation | **zod** (env + request bodies) |
| Telemetry | **OpenTelemetry** SDK + auto-instrumentations → OTLP HTTP → collector |
| Tests | Node's built-in `node:test`, real Postgres + Redis + real sockets |

### Infra / DevOps
Docker (multi-stage image, distroless-style non-root runtime), Docker Compose, Caddy 2,
Cloudflare Tunnel (`cloudflared`), OTel Collector contrib, GitHub Actions, GHCR, GCP Compute
Engine (VM, now decommissioned) with Workload Identity Federation + IAP + OS Login, Cloudflare
Workers static assets, Wrangler.

### Tooling
Prettier (+ astro plugin), html-validate, playwright-core (drives an installed Chrome/Edge;
never downloads a browser), Lighthouse CI (`@lhci/cli`), sharp (image pipeline), wrangler.

---

## 7. System architecture

### Designed topology (dossier §5)

```
                    Cloudflare (DNS · CDN · TLS · WAF · DDoS)
                     │                              │
       Workers static assets                Cloudflare Tunnel (outbound only,
       dist/  →  /  (Astro)                 no inbound ports on the VM)
                 /live/ (React)                     │
                                             Caddy (:80, internal)
                                                    │
                                             Fastify API ── WebSocket /v1/live
                                              │        │
                                      PostgreSQL 17   Redis 7      (internal network,
                                       + RLS                        no route off host)
                                              │
                                      Purge worker · OTel collector
```

Same origin for everything: the static pages, `/live/`, and the API paths (`/v1/*`,
`/health*`, `/r/*`) all sit behind `kishanthorat.com`. That is why the API has no CORS
headers and the `/live/*` CSP uses `connect-src 'self'`.

### Production reality (since S16)
- `/`, inner pages, `/live/`, `/live/archive/` → served by Cloudflare Workers static assets.
- `/health`, `/v1/*`, `/r/*` → still routed to the tunnel, which has no connection (HTTP 530 /
  Cloudflare error 1033). The site does not call them in its shipped configuration.
- `/live/` replays `recorded-exchanges.json`, captured from the real stack and re-verified by
  CI against a freshly started real API on every push.

### Three surfaces, one truth
- `content/origin.json` is the single place the origin is written.
- `content/banned.json` is shared by every surface.
- `/api/profile.json` is generated from the same content collections as the pages; the live
  estate reads it rather than retyping it.
- The experience app's copy reaches the build as data (`copy.json`) so the banned-word gate
  can scan it.

---

## 8. Surface 1 — the static site (`apps/static`)

**Role:** fast lane for recruiters, SEO surface, machine layer, no-JS path, fallback.
Authoritative for every published claim.

### Routes
| Route | Content |
|---|---|
| `/` | The **ten-station image world**: ten numbered "stations" (01 Enter … 10 End), each a fixed-ratio stage over a generated plate image, with every word as real HTML. Primary CTA "Enter the live system →" to `/live/` |
| `/systems/` | Register of the three systems, each showing its own disclosed limitation |
| `/systems/hospital-operations/`, `/menu-platform/`, `/electrical-platform/` | Case studies with SVG architecture diagrams, decisions, evidence, limitations |
| `/experience/` | Career as a timeline; hero screens carry the career data (S19) |
| `/engineering/` | "How I work": principles, decisions, lessons |
| `/about/` | About, with the owner's photo from plate 07 |
| `/cv/` | HTML CV; `cv.pdf` is a committed print of it |
| `/404` | Real styled 404, `noindex`, no canonical |
| `/api/profile.json` | Machine-readable profile (includes a `demonstration` sibling block, labelled a demo) |
| `/llms.txt` | Guide for AI agents, including "Verifying the claims rather than quoting them" |
| `/robots.txt`, `/sitemap-index.xml` | 9 indexed URLs; noindex routes excluded |
| `/og/<slug>.png` | Open Graph cards generated at build |
| `/dev/components/` | Component gallery, `noindex`, not in sitemap |

### The homepage station system
- A station is a **fixed 3:2 stage** with `container-type: inline-size`; `--u` = one reference
  pixel (`calc(100cqw / 2528)`), so measurements from the 2528×1685 references go into CSS as
  arithmetic and callouts stay pinned to the artwork at every width.
- Below 1024px the wide composition is replaced by a stacked narrow composition (only one is
  in the accessibility tree at a time). 1025–1599px uses a "scene, then its detail" laptop
  layout; ultrawide screens cap frame height at 2× viewport.
- Shared stage kit: `Stage`, `Panel`, `Callout`, `Chip`, `StatRow`, `TraceRail`, `Sparkline`,
  `Donut`, `Gauge`, `MetricCard`, `RankedList`, `Feed`, `StageTimeline`, `FlowDiagram`,
  `DecisionTree`, `Inspector`, `StatusBar`, `Legend`, `DissectionIndex`, `Note`.
- **Empty states are first-class**: an unmeasured series renders a dashed baseline with a
  label, not a flat zero line.
- Invented numbers from the reference images (uptime %, request rates, tenant counts) were all
  struck and replaced with true repository facts (e.g. 3 systems, 12 decisions, 5 evidence
  chips, 2 lessons, as of 22 Aug 2026) or explicit "not measured".

### Inner-page art
`config/page-art.ts` declares which plate each route may show; `PlateImage` refuses an
undeclared plate and `station-check` fails the build on any mismatch.

### Client scripts (all tiny, mostly inline)
| Script | Purpose |
|---|---|
| `liveness.ts` | One measurement written to `<html data-liveness>`, read by every instrument. In the shipped (recorded) build it makes **no request** and states "recorded"; with `PUBLIC_LIVE_BACKEND=on` it times `fetch('/health')` |
| `stage-motion.ts` | Arrival choreography of stations (opacity + individual `translate`/`scale` only) |
| `pointer.ts` | Trailing ring + "lamp" over the art; mouse only; off under reduced motion/forced colours |
| `chapters.ts` | Chapter rail ticks |
| `visual-world.ts` | Plate layer / parallax driver |

Motion is decoration over a page complete without it, except the **trace pulse**, which
crosses the rail at the measured round trip ×25 (only when a measurement exists).

### Machine layer
`/api/profile.json`, `/llms.txt`, JSON-LD (`Person`, `ProfilePage`, `SoftwareApplication`),
canonicals and OG tags all derive from the same source. `machine-parity` asserts they agree
with the pages.

---

## 9. Surface 2 — the live surface (`apps/experience`)

Built to `dist/live/`. `noindex`, out of the sitemap (the static site is the SEO layer).

### Public `/live/` — "the working drawing" (since S15/S16)
- An architectural **drawing set**: paper ground, graphite ink, colour by meaning only
  (cyan = tenant boundary, vermilion = refusal, green = LIVE, violet = KT mark).
- **Set A — five demonstration sheets**, each its own URL:
  `A-101 /live/isolation/`, `A-102 /live/limits/`, `A-103 /live/payments/`,
  `A-104 /live/fraud/` (alias `/live/duplicates/` → 301), `A-105 /live/ai/`.
- **Set B — three investigations of real defects** from this repository's history:
  `/live/b-201/`, `/live/b-202/`, `/live/b-203/` — each reads symptom → evidence →
  investigation → cause → fix → protection → source commits.
- A **title block** states only what the system said: status, tenant, valid-until clock, edge
  and measured round trip, transport, live channel, presence, revisions.
- Media: DOM for words/evidence, **SVG** for the plans (laid out in CSS pixels), no WebGL.
- Motion is five verbs — **draft, ink, hatch, stamp, revise** — each triggered by a real state:
  request sent → dashed line; response → line inks; 403 → wall inks cyan with the live
  `pg_policies` predicate; audit row over socket → revision cloud. Every dimension number is
  `performance.now()` around the real fetch.
- Each sheet reads plain words first, then a collapsed "technical evidence" block (exchanges,
  SQL, plan, policy, digests).
- Weight: ~24 KB gz app JS + ~79 KB gz React, ~4.8 KB gz CSS.

### Modes: LIVE / PARTIAL / RECORDED — derived, never chosen
| Mode | When |
|---|---|
| LIVE | A tenant was provisioned and the socket said `hello` (only with `VITE_LIVE_BACKEND=on`) |
| PARTIAL | Real tenant, channel down; revisions read from `/v1/audit` and labelled so |
| RECORDED | No control plane (the deployed state). Plays real captured exchanges at their real intervals, labelled with capture time and environment, never attributed to the visitor; no receipt |

### The recorded set
`apps/experience/src/live/recorded-exchanges.json`, produced only by
`scripts/capture-exchanges.mjs` against the production-shaped stack (captured
2026-10-04T08:31Z). Keys redacted, never hand-edited, validated on load. CI captures a fresh
set on every push and compares by **behaviour** (statuses, outcomes, routes, refusing policy,
replays, digests, audit rows — never timings or ids); a deliberately tampered copy must fail.

### `/live/archive/` — the preserved ten-station 3D world
The R3F world built in P4–P9 and R-series (stations: enter, systems, dissection, data, lab,
live, think, build, proof, end, plus the demonstration stations). Entry `src/archive.tsx`,
shell `archive/index.html`, unlisted and `noindex`. Contents:
- Kit: `Plate`, `Chip`, `Conduit`, `Core`, `Housing`, `Field` (GPU point field), `Globe`
  (wireframe graticule, no textures — a lit earth would claim a global footprint that does
  not exist), `CityField`, `CameraRig` (the only thing allowed to move the camera →
  "one continuous take"), `LabelLayer` (DOM labels projected from 3D), `Sparkline`, `BloomPass`.
- `kit/glow.ts`: `Measurement = number | null`; null returns darkness, never a default.
- Custom GLSL (`render/shaders.ts`): fresnel shells instead of `MeshTransmissionMaterial`
  (instancing-friendly), isolation membrane, packets.
- **Quality governor** (`render/quality.ts`): rolling p95 frame time over 120 frames;
  downgrade on one bad window, upgrade after four good ones + cooldown. Tier 3 full · tier 2
  half-res bloom, no DOF · tier 1 no post, reduced counts. Never asks the user.
- **Choreography** (`beats/choreography.ts`, GSAP): slow → stop → hold → resume on a real 403,
  by scaling the R3F clock's `timeScale` at the root.
- `recorded-session.json`: a real captured session (25 events over 62 s) used for REPLAY.
- Restoring it as `/live/` is one line (point `index.html` at `src/archive.tsx`).
- Tags `backup-3d-world-065f51e`, `live-ten-stations-090589d` preserve it in git.

### Build details
- Two Rollup inputs (drawing + archive); per-sheet and per-station HTML pages generated with
  their own titles, descriptions and canonicals (`vite.config.ts`).
- `react` manual chunk (react, react-dom, scheduler only).
- `sourcemap: 'hidden'`; `.assetsignore` excludes `*.map` from upload.
- `__API_BASE__` / `__LIVE_URL__` runtime overrides let the production build be pointed at a
  local control plane for testing (the artifact under test is the artifact that ships).
- Session stored in `localStorage` (short-TTL demo key only), discarded after TTL.

---

## 10. Surface 3 — the control plane (`services/api`)

**This is the demo plane**: a physically separate database with no path to any production
system. It says so in its own responses.

### Tenant lifecycle
`provision → seed → operate → expire → purge`
- `POST /v1/tenants` creates a tenant (`tnt_<9 random bytes>`), seeds 8 records, sets a TTL
  (`TENANT_TTL_SECONDS`, default 1800 s), and returns an API key **once**:
  `dmo_<publicRef>_<secret>`. Only a SHA-256 of the key is stored.
- The **purge worker** (`src/worker/`) is a separate process on its own timer
  (`PURGE_INTERVAL_MS`, default 15 s). It takes a Postgres advisory lock (`runExclusive`),
  finds due tenants via one narrow `SECURITY DEFINER` function, then deletes each tenant's
  data **inside that tenant's own RLS scope**, one transaction per tenant.
- After purge the key returns **410 `tenant.purged`**. Audit rows **survive** the purge on
  purpose (they are the visitor's take-away).
- Closes a real lesson from the menu platform: there, a purge was documented but no job ran
  it; here the job exists and runs.

### Two isolation layers (additive)
| Layer | Where | What |
|---|---|---|
| 1. Server-derived org scope | Application | `tenant_id = $orgId` on every tenant-owned statement; `orgId` comes only from the verified credential. The pattern the production platforms run (ADR-0003). |
| 2. Row-level security | PostgreSQL | Policies on all tenant-owned tables, `FORCE` enabled, enforced against role `demo_app` (no `BYPASSRLS`, owns nothing). **The production platforms do not have this layer**, and the API says so in `/v1/tenants/me`. |

`withTenant(orgId, fn)` is the only doorway to tenant data: it opens a transaction and sets
`app.current_org` with `set_config(..., true)` (i.e. `SET LOCAL`), so scope can never leak
across pooled connections.

### Request pipeline
Fastify with `trustProxy`, `bodyLimit` 16 KB, raw-body retention for HMAC routes, global
rate limit (120/min per credential hash), a typed error plugin that never leaks stack/SQL/driver text, correlation ids, and an auth plugin that only
accepts `Authorization: Bearer` (not query strings or `X-Api-Key`).

### Configuration (`src/config/env.ts`, zod-validated)
Key defaults: `DB_POOL_MAX 10`, `DB_STATEMENT_TIMEOUT_MS 5000`, `TENANT_TTL_SECONDS 1800`,
`TENANT_SEED_RECORDS 8`, `TENANT_DEFAULT_TOKEN_BUDGET 50000`, `TENANT_MAX_RECORDS 100`,
`MAX_BODY_BYTES 16384`, `MAX_UPLOAD_BYTES 524288`, `RATE_LIMIT_GLOBAL_PER_MINUTE 120`,
`RATE_LIMIT_PROVISION_PER_HOUR 10`, `RATE_LIMIT_STATION_PER_MINUTE 10`,
`RECEIPT_TTL_SECONDS 604800`, `MODEL_DAILY_TOKEN_CEILING 200000`, `MODEL_TIMEOUT_MS 8000`,
`LIVE_MAX_CONNECTIONS 200`, `LIVE_MAX_CONNECTIONS_PER_ADDRESS 4`, `LIVE_HEARTBEAT_MS 20000`.
Empty-string env vars are treated as unset before parsing. Production refuses to boot
without `IP_HASH_PEPPER` and `ADMIN_TOKEN`.

---

## 11. The five demonstrations

Catalogue: `GET /v1/demonstrations` (unauthenticated) — what each proves, the curl that
reproduces it, the mechanism. The five ids (`isolation`, `payments`, `fraud`, `ai-cost`,
`limits`) are a contract; CI fails if the set changes. Every demonstration writes a real audit
row and emits a real OTel span.

| # | Demonstration | Mechanism | Recorded result |
|---|---|---|---|
| 1 | **Isolation break-out** | Cross-tenant read → **403** (demo shows refusal; production would 404 to avoid confirming existence). `GET /v1/demos/isolation/inspect/:id` returns the live predicate read from `pg_policies` — `(tenant_id = app_current_org())` — a real `EXPLAIN` plan (policy expanded as a One-Time Filter), both layers' results, and the branch that refused | 403, both layers `rowsReturned: 0` |
| 2 | **Payments idempotency** | Webhook signed with **HMAC-SHA256 over the raw body**, verified with `timingSafeEqual`; activation via `INSERT … ON CONFLICT DO NOTHING` on a unique key. Dual path (webhook + client-verify) converges. `/keys/:key` opens the deciding key. Browser uses only the client-verify path (the webhook secret never ships) | 4 simultaneous webhooks → 1 `activated`, 3 `replayed`; forged signature → 401 |
| 3 | **Duplicate evidence (fraud)** | SHA-256 of the uploaded bytes + per-tenant unique constraint. The image itself is never stored. Upload size-capped | 201, then 409 `rejected-duplicate` |
| 4 | **SQL-first AI routing** | A fixed intent table; each intent owns one hand-written parameterised SQL statement (record count, recent records, audit count, expiry, duplicate attempts, payment replays). Matched → answered from SQL at **0 tokens**. Unmatched → escalates to the model plane and decrements the per-tenant budget. Two ceilings: per-tenant budget + Redis day-keyed estate-wide ceiling (fails **closed** if Redis is down). No text-to-SQL path exists. No model provider configured → says so instead of inventing a reply | data-plane 0 tokens; model-plane 266 tokens charged |
| 5 | **Rate limiting** | Redis-backed `@fastify/rate-limit`, keyed by a hash of the bearer token; `/v1/demos/limits/hammer` has its own tight bucket (10/min) | 10 × 200, then 429 with `Retry-After: 60` |

**Take-away (A14):** `POST /v1/receipt` issues a **stateless signed permalink**
(`orgId.expiry.HMAC`, 7-day TTL); `GET /r/:token` renders the session's audit log, the
predicate that blocked you, and reproduction curls — and keeps working after the tenant is
purged. Email is opt-in only.

**Rule used everywhere:** denial paths **commit the audit row, then throw** — otherwise the
rollback erases the record of the blocked attempt.

---

## 12. Database design

PostgreSQL 17. Migrations in `services/api/src/db/migrations/`, applied by `migrate.ts`
under a blocking `pg_advisory_lock` (safe for concurrent replicas), tracked in
`schema_migration`. From first deployment, schema changes are new migrations, never edits.

| Migration | Adds |
|---|---|
| `001_control_plane.sql` | `app_current_org()`, tables `tenant`, `tenant_credential`, `demo_record`, `audit_event`, `tenant_budget`; RLS enabled + forced; policies; `auth_resolve_credential(hash)` and `lifecycle_due_tenants(limit)` |
| `002_roles_and_grants.sql` | Roles `demo_app` (login, no BYPASSRLS, owns nothing) and `demo_definer` (NOLOGIN, BYPASSRLS, owns only the two definer functions); grants |
| `003_proof_engine.sql` | `payment_activation` (unique key), `fraud_submission` (per-tenant unique hash), both under RLS and purged |
| `004_live_spine.sql` | `audit_event_notify()` + `AFTER INSERT` trigger calling `pg_notify`; `duration_ms` on audit rows |

**Exactly two cross-tenant capabilities** exist (both `SECURITY DEFINER`, fixed signature,
unreachable from any route): credential resolution (auth must identify a tenant before it can
scope) and due-tenant discovery (the purge finds work; it never does work outside RLS).
Adding a third is an architecture decision.

Rule: every new tenant-owned table needs a line in the purge and an assertion in
`tenant-lifecycle-purge.test.js`.

---

## 13. API reference

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | none, never rate-limited | Liveness |
| GET | `/health/ready` | none | Readiness: touches Postgres, Redis, live listener; 503 if any is down (`livePlaneAvailable`) |
| POST | `/v1/tenants` | none (10/hour per address) | Provision a tenant; returns key once + disclosure |
| GET | `/v1/tenants/me` | Bearer | Tenant info incl. the isolation-layer disclosure |
| GET | `/v1/records` · `/v1/records/:id` | Bearer | Read records (cross-tenant id → 403 `isolation.denied`) |
| POST | `/v1/records` | Bearer | Create a record (capped per tenant) |
| GET | `/v1/audit` | Bearer | The tenant's audit log |
| GET | `/v1/budget` | Bearer | Token budget |
| GET | `/v1/demonstrations` | none | The five-demonstration catalogue |
| GET | `/v1/demos/isolation/inspect/:recordId` | Bearer | Predicate, plan, both layers (200 by design — the explanation is the demo) |
| POST | `/v1/demos/payments/webhook` | HMAC signature | Signed activation |
| POST | `/v1/demos/payments/verify` | Bearer | Client-verify activation path |
| GET | `/v1/demos/payments/keys/:key` · `/activations` | Bearer | Inspect idempotency keys / activations |
| POST | `/v1/demos/fraud/evidence` | Bearer | Submit evidence bytes (hash-checked) |
| GET | `/v1/demos/fraud/submissions` | Bearer | List submissions |
| POST | `/v1/demos/ai/ask` | Bearer | SQL-first routed question |
| GET | `/v1/demos/ai/intents` | Bearer | The fixed intent table |
| POST | `/v1/demos/limits/hammer` | Bearer | Tight-bucket endpoint |
| POST | `/v1/receipt` | Bearer | Issue signed receipt permalink |
| GET | `/r/:token` | token | Render receipt (outlives tenant) |
| GET (WS) | `/v1/live` | optional key | Live spine (§14) |
| POST | `/internal/purge/run` | `x-admin-token` | Ops aid; **404'd at Caddy**, VM-only |

---

## 14. Live spine (WebSocket)

- **The database is the event source.** The `audit_event` trigger calls `pg_notify`;
  PostgreSQL delivers `NOTIFY` only on commit, so an event cannot exist without a committed
  row, and a rolled-back write emits nothing. No second emitter; Redis is not used for fanout.
- Messages: `hello` (protocol, limits, disclosure) → client; `subscribe`/`unsubscribe` (scope
  `self` needs a credential, or `world`); `event` (one committed audit row); `presence`;
  `ping` heartbeat. Contract: `src/live/envelope.ts`.
- Events carry `durationMs` (real measured, or `null` — never 0 as a stand-in),
  `occurredAt` (commit time) and `publishedAt` (gateway receipt time).
- **Presence is non-identifying by construction:** a Redis sorted set of random 128-bit
  per-connection ids scored by heartbeat, plus a short-TTL key per active tenant. No IP, user
  agent, cookie or join time. Other tenants appear under per-connection pseudonyms (`vol_…`)
  derived from an in-memory salt: stable within a session, unrelated across sessions. The
  presence message has exactly five fields, asserted by a test.
- Nothing is buffered or replayed; missed events are read from `/v1/audit`.
- Connection ceilings: 200 total, 4 per address. Early frames that arrive before the
  subscriber is registered are queued (fix B-201).

---

## 15. Security

### Origin and transport
- **No inbound ports** on the VM; `cloudflared` dials out. Postgres, Redis, worker and the
  collector sit on an `internal: true` Docker network with no route off host.
- Caddy: `admin off`, strips `Server`, adds `nosniff`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY`, `CSP default-src 'none'` on API responses; `/internal/*` → 404.
- Containers: non-root user (uid 10001), `read_only`, `tmpfs /tmp`, `no-new-privileges`,
  memory limits; image pinned by digest.

### Static and live site headers (`dist/_headers`, generated at build by `emit-headers.mjs`)
- **CSP computed, not written:** every inline `<script>` in the build is SHA-256 hashed and
  exactly those are allowed (no `'unsafe-inline'`). Static pages: `connect-src 'none'`.
  `/live/*`: `script-src 'self'`, `connect-src 'self'`, `worker-src blob:`. `img-src` derived
  from `PUBLIC_VISUAL_WORLD_BASE` if set. `frame-ancestors 'none'`.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`,
  `Cross-Origin-Opener-Policy: same-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`,
  `X-Content-Type-Options`, `Referrer-Policy`.
- `gate:policy` composes `_headers` the way Cloudflare does and fails on doubled CSPs (B-202).

### Application
- Fixed endpoint surface; **no arbitrary SQL**, ever. AI router never generates SQL.
- Keys: random, shown once, stored as SHA-256; accepted only in the `Authorization` header.
- IP addresses stored only as peppered hashes (`IP_HASH_PEPPER`).
- HMAC-SHA256 webhook verification over the raw body with constant-time compare.
- Body and upload size caps; per-IP provisioning limit; per-credential and per-station limits.
- Rate limiter fails **open** on Redis outage (edge limiter is the other layer; failing closed
  would turn a Redis blip into an outage). The AI spend ceiling fails **closed** (the failure
  with a bill attached is refused).
- Errors never leak stack frames, SQL, driver text or paths.
- **Adversarial suite:** 47 attacks (auth bypass, header spoofing of org id, nine injection
  payloads, prototype pollution, oversized/nested/malformed bodies, content-type and method
  confusion, internal-plane access, disclosure, limiter) — all refused. Disabling RLS during
  the suite proved RLS is load-bearing (layer 1 still refused; the DB returned the foreign row).

### Secrets
In GitHub Actions `production` environment secrets only; written to the VM's `.env` over the
IAP tunnel at release time; never in git or the image. Required: `POSTGRES_USER`,
`POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `IP_HASH_PEPPER`, `ADMIN_TOKEN`,
`PAYMENT_WEBHOOK_SECRET`, `RECEIPT_SIGNING_KEY`, `CLOUDFLARE_TUNNEL_TOKEN`. No SSH key and no
GCP service-account key exist (OIDC + Workload Identity Federation instead). R2 uploads use
`wrangler login` OAuth — no access keys anywhere. Print-only contact details live in
`content/print-contact.json`, read only by `cv-pdf.mjs`, never by the site.

### Dependency hygiene
`npm run audit:prod` (`scripts/audit-check.mjs`) = `npm audit --omit=dev --audit-level=high`
with a mechanism for narrow, self-re-verifying, dated exceptions (currently zero).
Lockfile rule: on any dependency change, delete `node_modules` + lockfile, reinstall, and
verify `npm ci` **on Linux** (a Windows-only success broke CI twice — the `@emnapi/runtime`
incident).

---

## 16. Images, fonts, icons, PDF and video

### The visual-world plates (homepage and inner-page artwork)
- **Ten generated plates** (`01-enter` … `10-end`), derived from the ten approved references
  in `design-references/`. References are visual specifications, never shipped.
- **Masters:** 57 MB of PNG in `visual-world-masters/`, outside the served directory, never
  deployed.
- **Pipeline:** `scripts/optimize-visual-world.mjs` (sharp). It *benchmarks* candidate
  encodings against the master using four measures — mean error, p99 error, dark-region error
  (banding), and Sobel edge loss (thin lines) — and picks settings from evidence.
- **Output:** content-hashed **AVIF + WebP** at a width ladder **768 / 1280 / 1920 / 2528**
  (`01-enter-1280.93e1d090.webp`), 70 files, ~7.4 MB on disk, listed in
  `visual-world-manifest.json`. Deterministic (byte-identical reruns); orphaned old hashes
  pruned. Optional composed crops exist in the pipeline (currently empty).
- **Delivery:** `<picture>` with `srcset`; the opening plate gets `fetchpriority="high"`,
  others low priority / lazy; a source capped at the 1920 rung for screens up to 1920px.
- **Instant previews:** `scripts/visual-world-previews.mjs` makes ~250-byte 64×43 blurred
  WebP previews, shipped as a generated stylesheet (`plate-previews.css`), so a frame shows its
  scene on first paint. `station-check` fails if a preview is stale.
- **Hosting:** served from Cloudflare Workers static assets at `/visual-world/`. An R2 path is
  built and ready (`scripts/upload-visual-world.mjs`, `PUBLIC_VISUAL_WORLD_BASE`) but **not
  enabled** in the shipping configuration.
- Honesty treatment: invented figures in the art are withdrawn in text on the frame (e.g. the
  lit globe is stated to be illustration; the system runs in one region on one VM). Plates 07
  and 08 show the owner, approved as his likeness (S7).

### Open Graph cards
`/og/<slug>.png` generated at build: **Satori** lays out and outlines glyphs from static Inter
woff faces, **sharp** rasterises to 1200×630. Byte-identical run to run.

### Icons
`scripts/make-icons.mjs` renders `favicon.svg` (KT mark drawn as strokes) into `favicon.ico`
(16/32/48), `favicon-96.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`,
plus `site.webmanifest`.

### Fonts
Self-hosted, Latin-subset variable woff2: Inter and JetBrains Mono (OFL licences committed).
`font-display: swap` with preloads on the static site. The live drawing uses a static Inter
woff.

### CV PDF
`scripts/cv-pdf.mjs` prints `/cv` with playwright-core driving an installed Edge/Chrome,
injects print-only contact details, and rewrites PDF timestamps so output is deterministic
(`--check` regenerates twice and compares hashes). Committed; never generated in CI.

### Video
**There are no video assets in this project.** Product videos were noted as out of scope for
`/live/` (S16). Twelve case-study screenshot slots remain OWNER-INPUT markers (demo tenants
only, per rule 8).

### 3D assets
None loaded from files: the archived 3D world is procedural geometry + GLSL, with no textures
or models shipped.

---

## 17. Compression, caching and performance

### Compression
- **Brotli/gzip** applied by Cloudflare at the edge (homepage HTML ~12 KB brotli from ~85 KB
  raw; `/live/` JS measured 368 KB brotli for the old 3D bundle).
- **Exception:** `/live/` HTML shells send `Cache-Control: … no-transform` to stop Cloudflare
  Web Analytics injecting a beacon the CSP would refuse. Not applied site-wide because it would
  also stop brotli on the homepage's ~165 KB HTML.
- Build-side: Astro HTML compression; Lightning CSS minification; Vite/Rollup minified,
  chunked JS; images pre-encoded as AVIF/WebP.

### Caching (`dist/_headers`)
| Path | Cache-Control |
|---|---|
| `/_astro/*`, `/visual-world/*`, `/live/assets/*` (content-hashed) | `public, max-age=31536000, immutable` |
| `/fonts/*`, `/live/fonts/*` | `public, max-age=604800, stale-while-revalidate=2592000` |
| favicons/icons | `public, max-age=86400` |
| HTML pages | `public, max-age=0, must-revalidate` (`/live/` shells add `no-transform`) |

`emit-headers` fails the build if any file in an immutable folder is not content-hashed.

### Budgets (dossier §11) and measured results
| Budget | Target | Measured |
|---|---|---|
| Static page weight | < 90 KB gz excl. images/fonts | Home ~44 KB gz HTML+CSS (S9) |
| Static client JS | < 15 KB gz | Home: 0 external JS files; ~3.7 KB gz inline |
| LCP (static) | < 1.8 s mid-range mobile 4G | Home simulated mobile ~2.1 s local harness (see §29); inner pages 1.66–1.88 s simulated |
| CLS | < 0.05 | 0.000 |
| Lighthouse | ≥ 95 perf/SEO/BP on Home + flagship; accessibility 100 on all indexed routes | Inner pages 1/1/1/1; home mobile 0.99/1/0.96/1 |
| Experience | 60 fps mid-range at tier 2 | **Not measured on a real mid-range device** (desktop GPU: p95 ~6.6 ms) |

Other techniques: `content-visibility: auto` on deferred stations; font metric choices to
avoid CLS (`em` not `ch`); inline previews; `srcset` ladder; hidden source maps not uploaded.

---

## 18. Cloudflare — everything used

| Product / feature | Use |
|---|---|
| **Workers static assets** | Hosts `dist/` (no Worker script, no request-time code). Config in `wrangler.jsonc`: name `portfolio`, `html_handling: force-trailing-slash`, `not_found_handling: 404-page` |
| **Workers Builds** | Git-driven builds on push to `main`: `npm run build` at repo root |
| `_headers` | Security + caching headers (generated) |
| `_redirects` | Generated; retired `/live/<station>/` URLs and `/live/duplicates/` → 301 |
| `.assetsignore` | Keeps `*.map` source maps out of the upload |
| DNS / CDN / TLS | `kishanthorat.com` |
| **Cloudflare Tunnel** (`cloudflared`) | Designed path to the control plane with no inbound ports (currently unconnected → 530/1033) |
| `/cdn-cgi/trace` | Edge PoP for the arrival readout (e.g. "SIN, 76 ms measured") |
| **R2** | Upload script + config ready for plates; not enabled. (The three real platforms use R2 for their own storage.) |
| WAF / edge rate limiting | Part of the design (A13); dashboard settings, **not verifiable from the repo** |
| Web Analytics | Auto-injection is on in the dashboard; its beacon is blocked by CSP — owner action open |
| Pages | **Not used** — superseded by Workers static assets |

---

## 19. Infrastructure and DevOps

### Compose topology (`infra/compose.yml`, project `control-plane`)
| Service | Image | Notes |
|---|---|---|
| postgres | `postgres:17-bookworm` | scram-sha-256, volume `pgdata`, healthcheck |
| redis | `redis:7-bookworm` | no persistence, 256 MB, `allkeys-lru` |
| migrate | API image | one-shot `dist/db/migrate.js` |
| api | API image | 512 MB, read-only FS |
| worker | API image | purge worker, 256 MB |
| otel-collector | `otel/opentelemetry-collector-contrib:0.140.0` | OTLP in, debug exporter |
| caddy | `caddy:2-alpine` | bridges `internal` and `edge` networks |
| cloudflared | `cloudflare/cloudflared` | tunnel token from env |

- `compose.local.yml`: publishes Caddy on `127.0.0.1:8080` only, stubs `cloudflared`. Used
  for adversarial/load/capture runs. **Never deployed.**
- `compose.dev.yml`: Postgres/Redis/collector on loopback ports for tests.

### Docker image (`services/api/Dockerfile`)
Two-stage build on `node:24-bookworm-slim`: `npm ci` for the workspace, `tsc` build + copy SQL,
prune to production deps, then a runtime stage with a non-root user, `HEALTHCHECK` on
`/health`, and `node --import ./dist/telemetry/register.js dist/index.js`.

### Deploy (control plane) — `deploy-api.yml`, manual dispatch
1. Build and push to **GHCR**, pinned by digest.
2. Authenticate to **GCP with GitHub OIDC** (Workload Identity Federation, bound to this repo).
3. Reach the VM over **IAP + OS Login** (no SSH key secrets).
4. Ship `compose.yml`, `Caddyfile`, `otel-collector.yaml`; write `.env` from secrets.
5. Record outgoing image in `.previous-image`, migrate, roll, health-check through Cloudflare
   (`API_PUBLIC_URL/health`); automatic rollback on failure; `rollback` dispatch mode.

Status: workflow retained; **the VM no longer exists** (S16).

### Deploy (surfaces)
Push to `main` → Cloudflare Workers Builds → `npm run build` (Astro → `dist/`, Vite →
`dist/live/`, `emit-headers` → `_headers`, `_redirects`, `.assetsignore`). Every release is
then verified by fetching the origin and comparing hashes with the local build.

### Runbook
`docs/MAINTENANCE.md`: what runs, local stacks, gate meanings, deploy/rollback, routine ops,
six incident playbooks, release checklist, quarterly tasks (links, date qualifiers,
dependencies, Cloudflare edge), and what the runbook does not claim.

---

## 20. CI/CD pipelines

### `ci.yml` — on every push / PR
- **Build & truth gates:** `npm ci` → `audit:prod` → `format:check` → typecheck → build →
  copy → links → html → contrast → confidential → machine → fastlane → stations → policy
  (B-202) → release (B-203) → `verify:live` (real Chrome, no backend).
- **Recorded evidence conforms:** starts real PostgreSQL 17 + Redis 7 services, builds and
  migrates the API, starts it, captures the five demonstrations afresh and compares with the
  committed recording; uploads the fresh capture as an artifact.
- **Lighthouse (enforcing):** `@lhci/cli` autorun over 9 static routes.

### `api.yml` — on changes to `services/`
`npm ci` → audit → typecheck → build → migrate → **122 integration tests** against real
Postgres/Redis (output kept as an artifact on failure) → SQL assertions that RLS is enabled
and forced on every tenant table, that all five demonstrations are published, and that the
app role cannot bypass RLS → container image build + check the image contains migrations.

### Completion standard
A phase is done only when remote CI is green **at step level** (zero skipped gate steps), and
the deployed origin is fetched to prove the new build is actually reachable.

---

## 21. Quality gates — what each one proves

All run against the **built** `dist/`, not source. Each was proven by injecting a violation
and watching it fail.

| Gate | Script | Proves |
|---|---|---|
| copy | `copy-check.mjs` | Banned words absent from HTML and machine artifacts (`llms.txt`, `profile.json`, sitemaps, `live/copy.json`); fails if nothing to scan; locked-claim parity |
| links | `link-check.mjs` | Every internal link resolves to a built file |
| html | html-validate | Markup validity |
| contrast | `contrast-check.mjs` | WCAG AA on 34 real token pairings (incl. scrim over plates) |
| confidential | `confidential-parity.mjs` | Client/hospital content never exceeds the CV wording |
| machine | `machine-parity.mjs` | `profile.json`, JSON-LD, canonicals agree with pages; 404 noindex + no canonical |
| fastlane | `fastlane-check.mjs` | Home links `/live/`; demo stays out of `systems[]`; `/live/` noindex and not in sitemap; no static page loads bundled JS |
| stations | `station-check.mjs` | Station↔plate mapping, locked hero claim and chips, declared page art, previews fresh, the world's markup/CSS absent from undeclared pages, no static page references `/live/assets/` |
| policy | `policy-check.mjs` | Effective headers per surface as Cloudflare composes them (B-202) |
| release | `release-check.mjs` | The release script runs to completion under `bash -s` (B-203) |
| headers | `emit-headers.mjs` | Generates `_headers`/`_redirects`; fails on unhashed immutable files or bad plate base |
| audit | `audit-check.mjs` | No high/critical production advisories |
| verify:live | `live-verify.mjs` | `/live/` with no backend: 47–53 browser checks |
| verify:recording | `capture-exchanges.mjs --check` | Committed recording matches real behaviour |
| verify:render | `render-verify.mjs` | 35 local GPU checks of the archived 3D world (frames, tiers, reduced motion, degraded mode, a11y, CSP) — local only |
| verify:adversarial / verify:load | `adversarial.mjs` / `loadtest.mjs` | 47 attacks refused; load with served vs refused latency separated — need a running stack |

---

## 22. Testing

- **Control plane:** 122 integration tests (`node:test`), one file per tenant-owned resource
  and demonstration, against a real Postgres with real migrations, real Redis and real
  WebSockets. Includes an RLS-alone suite that removes the application-layer scope and asserts
  the database still refuses. `scripts/run-tests.mjs` tees output to `test-output.log` and
  deliberately never retries.
- **Browser:** `verify:live` (CI), `render-verify` (local GPU), site-wide responsive audits
  (local, 132 loads at 11 widths).
- **Security:** adversarial suite (47 attacks). **Load:** `loadtest.mjs` — 195,371 requests,
  zero 5xx (14 Aug 2026, single laptop; served p50/p95/p99 3.0/4.7/5.9 ms at concurrency 1).
  These are a ceiling for that machine, not a production capacity figure.
- **Conformance:** recorded exchanges re-verified against a live API on every push.

---

## 23. Observability

- OpenTelemetry SDK registered before app start (`--import ./dist/telemetry/register.js`),
  auto-instrumentation (HTTP, pg with SQL text), custom spans per demonstration
  (`demo.isolation.inspect`, `demo.payments.activate`, `demo.fraud.submit`, `demo.ai.ask` with
  `ai.route`/`ai.tokens_charged`, `lifecycle.purge_sweep`, `lifecycle.purge_tenant`).
- Correlation ids on every request and audit row.
- Collector: OTLP HTTP/gRPC → memory limiter → batch → debug exporter. **No durable trace
  backend** chosen yet. `OTEL_ENABLED=false` disables it without code changes.
- Health: `/health` (liveness), `/health/ready` (dependencies + live listener).
- Structured JSON logs (Fastify/pino, Caddy).

---

## 24. Accessibility

WCAG 2.2 AA on both surfaces:
- Lighthouse accessibility (axe) = 100 enforced on every indexed route.
- Contrast gate on tokens + a pixel probe of text over artwork and under the pointer lamp
  (worst ≥ 4.5:1).
- Tap targets ≥ 24×24 CSS px (padding + negative margin so layout doesn't move).
- Skip links with `tabindex="-1"` targets; correct heading order (components take heading
  level as a prop).
- `prefers-reduced-motion` verified **by execution**: transforms collapse; nothing withheld.
- Works with JavaScript off. On `/live/`, the document is the authoritative reading; canvases
  are `aria-hidden`; a polite live region announces outcomes.

---

## 25. How AI (Claude Code) was used to build it

- The product, architecture and constraints were written by the owner (as product architect)
  in `docs/MASTER_IMPLEMENTATION_DOSSIER.md`, addressed to **Claude Code** as the lead
  implementation engineer. Its first task was an adversarial review of the dossier against the
  repository, not code.
- `CLAUDE.md` (and the identical `AGENTS.md`, for other coding agents) is the standing contract
  every session reads first: authority chain, Truth Constitution, locked vs flexible decisions,
  "prove, do not assert", lockfile rules, budgets.
- **Locked** decisions (arc, palette semantics, the stack, honesty rules, phase order) need
  owner approval; implementation decisions are the agent's and are recorded in
  `docs/PHASE_LOG.md`.
- Every phase-log claim is backed by a demonstration: inject a violation, observe the failure,
  revert. The log records the agent's own mistakes and corrections (e.g. a misdiagnosis,
  a near-miss with `git worktree remove --force` deleting through a junction, a gate that
  silently matched nothing).
- The product itself contains **no LLM**: the AI demonstration routes to SQL first and the
  model plane is an optional configured provider (`MODEL_API_URL`), reported absent when
  unconfigured.

---

## 26. Project history

Three numbering schemes, all in `docs/PHASE_LOG.md`:

| Scheme | Entries | Summary |
|---|---|---|
| Phase 1–7 (3–5 Aug 2026) | Original static-site plan | Astro site, constitution as code, fast lane, case studies, narrative, machine layer |
| **P0–P8** (8–14 Aug 2026) | Dossier roadmap | P0 monorepo split (byte-identical build) · P1 control plane, RLS, purge worker · P2 five demonstrations · P3 WebSocket live spine · P4 R3F render layer · P5 fusion (cold open, break-out, stations) · P6 estate (one node of four) · P7 fast lane ↔ live reconciliation · P8 security headers, Lighthouse enforcing, 47 attacks, load test, runbook |
| P9, R0–R3, 03–10 (Aug 2026) | Redesign + reference reconstruction | Semantic colour register; ten-station 3D world built from a shared kit against ten references |
| Audit, S1–S19 (30 Sep – 5 Oct 2026) | Repair / quality stages | S1 dependency audit fix + migration race · S2 image-plate stations · S3/S4 surfaces separated (images on `/`, 3D on `/live/`) · S5 a11y sweep · S6 composed station interfaces · S7 owner restored to plates · S8 home motion · S9 responsive · S10 offline wording + inner pages · S11 art on every page · S13 caching + previews · S14 pointer + favicon · **S15 `/live/` becomes the working drawing** · **S16 no VM; recorded by design; Set B investigations; recording conformance in CI** · S17–S19 QA and polish |

---

## 27. Key engineering decisions and why

1. **Root `dist/` is the single deployment artifact** — one Worker, one assets directory.
2. **`pg`, not Prisma**, in the demo — RLS needs explicit transaction and session control, and
   the inspector shows real SQL and plans. (Production platforms use Prisma; deliberate.)
3. **`SET LOCAL` via `withTenant`** — plain `SET` would leak scope on pooled connections.
4. **Two definer functions only** — every cross-tenant capability is visible and reviewable.
5. **403 in the demo, 404 in production** — the demo must be *seen* refusing.
6. **Postgres NOTIFY as the event source** — no event without a committed row.
7. **ZSET presence, not a counter** — a missed decrement would fake liveness upward.
8. **Timer + advisory lock, not a cron library or queue** — Postgres already provides it.
9. **Copy as data (`copy.json`)** — minified bundles can't be scanned for banned words.
10. **CSP by hashing inline scripts** — no `'unsafe-inline'`.
11. **Static assets, no Worker script** — least to go wrong.
12. **Images on `/`, JavaScript on `/live/`** — a visitor who never clicks never pays for it.
13. **Recorded by design over faked live** — when the backend went away, `/live/` became
    honest recordings re-verified by CI rather than a pretend live system.
14. **Nav is a slot, not a flag** — stops one page's CSS leaking into every page.
15. **Exactly one attackable node** — the three production systems are data with
    `attackable: false`, `liveSignal: false`.

---

## 28. Notable defects found and fixed

- Denial audit row rolled back by the throw that denied the request (P1).
- Every audit row recorded the same actor (key parsed by `_` split) (P1).
- OTel collector silently rejecting every span (file exporter in distroless image) (P1).
- Rate limiter keyed by IP, not tenant (ran before auth) (P2).
- Socket subscribed to `world` only, dropping the visitor's own audit event (P5).
- Lockfile complete on Windows but not Linux (`@emnapi/runtime`) — twice (Phase 1, P4).
- `migrate()` concurrency race (`tuple concurrently updated`) — fixed with advisory lock (S1).
- CSP would silently block plates moved to R2 (`img-src` now derived) (Audit).
- Design CSS leaking site-wide via a layout import (S3).
- Gate regexes with literal backspace bytes that never matched (S11).
- Subscribe frames dropped before the gateway was ready (S15 client fix; B-201 server fix).
- Doubled CSP headers when Cloudflare composes `_headers` (B-202).
- Release script stopping silently under `bash -s` (B-203).

---

## 29. Known limitations and open items

Stated plainly; none are counted as done.

- **No backend in production** (owner decision, S16). `/health`, `/v1/*`, `/r/*` return 530.
  The live demonstrations are recorded runs, re-verified by CI — not live tenants.
- **60 fps on a mid-range device is unverified** — only measured on a desktop GPU.
- **Cloudflare WAF and edge rate limiting** are dashboard settings, not provable from the repo.
- **No durable trace backend** for OpenTelemetry.
- **Static LCP budget:** some inner pages measure 1.81–1.88 s simulated against 1.8 s (S11),
  flagged rather than declared met.
- **Cloudflare Web Analytics** auto-injection is blocked by the CSP (console error) — owner
  action: disable injection.
- **72 "as of Jul 2026" qualifiers** not refreshed, because the numbers were not re-checked.
- **Hospital telemetry permissions** unanswered — production nodes show published facts only.
- **12 demo-tenant screenshot slots** remain OWNER-INPUT markers. No videos.
- The runbook has not been battle-tested by a real production incident.
- An unreproduced 4-failure test run (P2) is recorded as open, not closed.

---

## 30. Commands cheat-sheet

```sh
npm ci                     # exact install for all workspaces
npm run dev                # static site on :4321
npm run exp:dev            # live surface dev server
npm run build              # static + experience into dist/, then _headers/_redirects
npm run verify             # typecheck, build, every offline gate (CI order)
npm run format:check
npm run audit:prod

npm run api:up             # dev Postgres/Redis/collector on loopback
npm run api:build && npm run api:migrate
npm run api:test           # 122 integration tests
npm run api:verify         # check + build + test
npm run api:down

npm run stack:up           # production-shaped stack, Caddy on 127.0.0.1:8080
LIVE_API=http://127.0.0.1:8080 npm run verify:adversarial
LIVE_API=http://127.0.0.1:8080 npm run verify:load
LIVE_API=http://127.0.0.1:8080 npm run verify:recording
npm run stack:down

npm run verify:live        # /live/ in a real browser, no backend
npm run verify:render      # archived 3D world, local GPU
npm run assets:optimize    # plates: PNG masters → AVIF/WebP ladder
npm run assets:previews    # ~250-byte instant previews
npm run assets:icons       # favicon set
npm run cv:pdf             # regenerate committed cv.pdf (local only)
```

Build flags: `VITE_LIVE_BACKEND=on` (live path in `/live/`), `PUBLIC_LIVE_BACKEND=on` (homepage
liveness probe), `PUBLIC_VISUAL_WORLD_BASE=<url>` (serve plates from R2/CDN).

---

## 31. Glossary

| Term | Meaning |
|---|---|
| Control plane | The Fastify + Postgres + Redis backend (`services/api`) |
| Demo plane | The control plane's isolated database of throwaway tenants |
| Fast lane | The static Astro site for quick reading and SEO |
| Machine layer | `llms.txt`, `profile.json`, JSON-LD, sitemap — for AI agents and crawlers |
| Station | One numbered composition on the homepage (01 Enter … 10 End) |
| Plate | One generated background artwork per station |
| Sheet | One page of the `/live/` working drawing (A-101 … A-105, B-201 … B-203) |
| Membrane / isolation boundary | The tenant boundary; the only thing coloured cyan |
| RLS | PostgreSQL row-level security |
| `withTenant` | The only function allowed to set tenant scope on a DB transaction |
| Recorded / replay | Real captured exchanges played back, labelled as such |
| Gate | A CI script that fails the build when a rule is broken |
| OWNER-INPUT | A marker for a fact only the owner can supply; never filled by invention |
| A4, A5, A6, A8, A11, A13, A14 | Approved implementation rulings from the P0 review (copy as data, recorded fixtures, edge PoP, frame-time tiers, budget exhaustion as a state, edge limiter, signed receipt) |
