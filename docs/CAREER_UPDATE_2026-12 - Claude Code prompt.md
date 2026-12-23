# Task: bring kishanthorat.com in line with my LinkedIn profile and CV (December 2026)

You are working in the `engineering-portfolio` repository (kishanthorat.com). My LinkedIn profile and CV were rewritten on 12 December 2026. The website still shows the old work history, old contact details and old positioning. Update the site so that the website, LinkedIn and the CV say the same thing everywhere, then ship it to production.

Section 3 of this file is the single source of truth for every fact about me. Where the repository disagrees with section 3, section 3 wins. Do not invent any fact, date, number, employer or link that is not in section 3 or already evidenced in this repository.

## 1. How to work

1. Read `CLAUDE.md` first and follow its standing contract, including the authority chain of planning documents and the append-only phase log.
2. Research before editing. Read the whole content layer and find every place a career fact is stated or derived. At minimum: `docs/CV_SOURCE.md`, the content collections under `apps/static/src/content` and `content/` (experience, systems, decisions, evidence, lessons), the Zod schemas in `apps/static/src/schemas/`, the pages (`/`, `/experience/`, `/about/`, `/cv/`, `/systems/*`, `/engineering/`), the machine layer (`/api/profile.json`, `/llms.txt`, JSON-LD, sitemap, Open Graph images), `content/origin.json`, print contact data, `README.md`, and anything under `apps/experience` that repeats my title or history.
3. Write a short plan listing every file you will change and why, then carry it out. Do not stop to ask me about wording; make the decision that best fits section 3 and record it.
4. Change content and data, not architecture. Do not redesign pages, restructure the build, change the design system or touch `services/api` unless a gate forces it. Reuse the existing components and schemas. If a schema needs a new field (for example employment type or a second experience group), extend it minimally and keep the build strict.
5. Keep the site's own rules: no banned marketing words, date qualifiers on numbers, a disclosed limitation for every system, machine/human parity, and published wording that never exceeds `docs/CV_SOURCE.md`. Update `docs/CV_SOURCE.md` first so that the parity gates check against the new facts.
6. Work on a branch. Merge to `main` and push only when every gate in section 5 passes locally. Production deploys from `main` through Cloudflare Workers Builds.
7. Append an entry to `docs/PHASE_LOG.md` describing what changed, the evidence that it works, and any open item you could not resolve.

## 2. What has to change

1. **Positioning.** The site presents me as an engineer to hire: "Software Engineer, Full-Stack and AI Automation". It must not lead with me as a founder or company owner. KodSpot is not listed as an employer or as "my company" in the experience timeline; the products are presented as systems I designed, built and operate.
2. **Experience timeline** (`/experience/`, `/cv/`, `profile.json`, JSON-LD, `llms.txt`): replace the current entries with the five roles in section 3.3, in the order given, in two groups: Professional Experience, then Freelance Experience.
3. **CV page and `cv.pdf`.** Rebuild `/cv/` from section 3 and regenerate the committed `cv.pdf` from it with the repository's own generation script, so the web CV, the PDF and my LinkedIn match.
4. **Contact and links** everywhere, including print contact, JSON-LD and `profile.json`: use section 3.1. Remove the old Outlook address wherever it appears.
5. **Home, about and engineering pages:** update the summary, skills and any sentence that states my current role, employer, client relationships or years of experience. Use date-anchored wording ("since 2022"), never a count of years.
6. **Systems case studies:** bring each status line and disclosed limitation up to date with section 3.5. Add Praxis as a system only if it fits the existing case-study schema without new components; otherwise list it on the experience or engineering page with its status. Do not publish client names beyond those in section 3.
7. **Remove or correct** anything listed in section 4.
8. **README:** the canonical address is `https://kishanthorat.com`.
9. **Open Graph images and titles** that contain my role or headline: regenerate so they match the new headline.

## 3. Canonical facts (single source of truth, 12 December 2026)

### 3.1 Identity and contact

- Name: Kishan Thorat
- Headline: Software Engineer | Full-Stack and AI Automation
- Location: Belagavi (Belgaum), Karnataka, India
- Email: contact@kishanthorat.com
- Phone: +91 95386 65107 (CV and print only; keep it out of public HTML if the site currently keeps it out)
- LinkedIn: https://www.linkedin.com/in/kishanthorat
- GitHub: https://github.com/KishanThorat111
- Portfolio: https://kishanthorat.com
- Availability: open to Software Engineer, Full-Stack, Forward Deployed Engineer and AI automation roles; remote from India, or relocating to the UK, UAE or US. Available immediately.
- Languages: English (CEFR C1, assessed by Ecctis UK), Hindi, Marathi, Kannada

### 3.2 Summary

Software engineer working across the full stack and AI automation since 2022. Builds, tests and maintains production web applications with Node.js, React, Next.js, TypeScript, PostgreSQL and MongoDB on Azure, AWS and GCP, and automates business workflows with n8n and LLM APIs. Day-to-day strengths: fixing defects, shipping features, code audits, release testing and documentation. Took a multi-tenant hospital platform from first commit to daily production use as its only engineer. Works remotely with UK teams.

### 3.3 Experience (use these titles, organisations and dates exactly)

**Professional Experience**

1. **Software Engineer, Vedha IT Solutions.** November 2025 – November 2026. Remote, India. Full-time.
   - Fixed defects and delivered features on OPS360, a cloud business-operations platform, in a React, Node.js, Express and MongoDB codebase.
   - Deployed and operated a self-hosted n8n platform on an Azure VM in queue mode with Redis for multiple customers.
   - Built production n8n workflows: AI customer-support chatbots on WhatsApp Business API, restaurant booking agents using Google Calendar and Sheets, automated CV screening and lead generation.
   - Automated tenant provisioning through the n8n REST API, so a new subscriber's database, cloud resources and workflow are created with no manual steps.
   - Audited 16 product modules across about 10 microservices for code quality and compliance, fixed defects and supported UK GDPR and India DPDP reviews.
   - Led testing: triaged bugs, managed the defect backlog and coordinated fixes; ran daily stand-ups.
   - Built a 1,500+ page Confluence knowledge base across 10 team spaces.
   - Describe OPS360 only as "a cloud business-operations platform". Do not name its owner.

2. **Software Engineer, Delisys Technologies.** January 2023 – October 2025. Remote (UK company). Full-time.
   - Fixed defects across front end, back end and APIs on the company's web products for UK clients.
   - Improved existing features and built new ones, from requirement through to release.
   - Handled support tickets and customer complaints: investigated, documented cause and resolution, tracked to closure.
   - Ran recurring audits of product pages and features and functional and regression testing for each release.
   - Worked with the products' Microsoft Azure environments for hosting and deployments; maintained technical and user documentation.
   - Technologies: JavaScript, TypeScript, Node.js, REST APIs, SQL, MongoDB, Azure, Git, Postman, Jira.
   - Product names are confidential. Do not name any Delisys product and do not mention OPS360 in this entry.

**Freelance Experience**

3. **Freelance Software Engineer, KLE Dr. Prabhakar Kore Hospital & MRC and KLE Hotel Management, Belagavi.** March 2026 – October 2026. Freelance, alongside the full-time role.
   - Designed, built and operate a multi-tenant housekeeping platform, live at the hospital since March 2026: QR and photo proof of cleaning, staff attendance, QR complaints and NABH compliance reports across 100+ QR-coded locations.
   - Backend in Node.js, Fastify, Prisma and PostgreSQL: 198 API endpoints, 25 data models, role-based access and per-hospital data isolation verified by tests.
   - Resolved a production out-of-memory incident by moving report queries into PostgreSQL aggregations; five concurrent dashboard sessions went from crashing a 400 MB container to using 73 MiB.
   - GitHub Actions deployments to a GCP VM (Docker Compose, Caddy, Cloudflare R2 storage) with readiness checks and automatic rollback.
   - AI assistant over live data using Vertex AI Gemini and Azure OpenAI with per-hospital token budgets; personal fields encrypted with AES-256-GCM.
   - Admissions website for KLE Hotel Management with enquiry capture and an admin panel (React, Next.js, Cloudflare Workers).

4. **Web Developer (Freelance), Vajra Global Limited.** March 2023 – December 2023. Remote (UK client).
   - Designed and built the company's mobile-friendly IT services website; built demo applications, AI bots and AI agents to client requirements; maintained project documentation.

5. **Full-Stack Developer (Freelance), Avant Data Ltd.** November 2022 – October 2023. Remote (UK client).
   - Built a full-stack e-commerce proof of concept with Angular, TypeScript, Node.js, Express and MongoDB: catalogue, search, cart, checkout, admin panel, JWT authentication and role-based access.
   - Built the company's IT services website and WordPress tech blog, and AI bots on WhatsApp and Telegram, including a billing bot for a solicitors' firm that turns dictated hours into a finished invoice.

### 3.4 Skills

- Languages: JavaScript, TypeScript, Python, SQL, HTML, CSS
- Backend: Node.js, Fastify, Express.js, REST APIs, JWT authentication, role-based access control, Prisma, Zod
- Frontend: React, Next.js, Angular, Tailwind CSS, Vite, Progressive Web Apps (offline-first)
- Databases: PostgreSQL (including row-level security), MongoDB, Redis, SQLite
- Cloud and DevOps: Microsoft Azure, AWS (EC2, S3, SES), Google Cloud Platform (Compute Engine, Vertex AI), Cloudflare (R2, Workers, Tunnel), Docker, Docker Compose, GitHub Actions CI/CD, Caddy, Linux
- AI and automation: n8n (self-hosted, queue mode), LLM integration (Google Gemini, OpenAI, Azure OpenAI, Claude), AI chatbots on WhatsApp and Telegram, Claude Code, GitHub Copilot, Model Context Protocol (MCP)
- Testing and quality: Playwright, integration and regression testing, API testing with Postman, code audits
- Practices and tools: multi-tenant SaaS, Agile, Git, GitHub, Jira, Confluence, technical documentation

### 3.5 Systems and projects (status checked 12 December 2026)

| System | Status to state | Notes |
| --- | --- | --- |
| WTMS, hospital housekeeping platform | Live in production since March 2026 at KLE Dr. Prabhakar Kore Hospital & MRC | Runs on a GCP VM with Cloudflare R2. One hospital. The offline phone outbox is built and tested but not yet released to production. |
| Praxis, digital lab journal for colleges | Six releases in December 2026; demo live at praxis-demo.kodspot.app; the college pilot has not started | Built for KLE Hotel Management. Specification and architecture are mine; built with AI-assisted development under my review. React, TypeScript, Fastify, PostgreSQL row-level security, AWS EC2, S3, SES. |
| Electrical maintenance platform | Pre-launch; server currently switched off | 681 API tests and 236 browser tests passing at its November 2026 audit. |
| Menu Scanner, QR menu SaaS | Built and deployed February to July 2026; application server switched off since 5 December 2026 | Razorpay subscriptions and UPI links. Do not call it live. |
| AI business apps on self-hosted n8n | Live in production since November 2026 (chat.kodspot.online) | Website chatbot, CV screening, marketing tool; n8n in queue mode on AWS EC2 with PostgreSQL and Redis. |
| AI ordering and billing bots on Telegram | Built July to September 2025 for UK businesses | Python, Google Gemini, Docker, GitHub Actions. |
| This portfolio | Static site live; the control plane is retired and `/live/` replays a recording | Keep the existing disclosure. |

Flow (GST invoicing) is my own internal invoicing tool. Do not present it as a product or client system.

### 3.6 Education and certifications

- Bachelor of Engineering (B.E.), Electrical and Electronics Engineering, Angadi Institute of Technology and Management (VTU), 2014 – 2018. Assessed by Ecctis as comparable to a UK Bachelor (Honours) degree.
- Master of Science (M.Sc.), Yoga, Annamalai University, 2020 – 2022.
- Certificates (2024): DevOps Professional Certificate (PagerDuty), Docker Foundations Professional Certificate (Docker), JavaScript Foundations Professional Certificate (Mozilla), Career Essentials in GitHub (GitHub), Career Essentials in Generative AI (Microsoft).

## 4. What must not appear anywhere on the site

- Any statement that I am currently employed at Vedha IT Solutions, or that Delisys Technologies is a client reached through Vedha, or that OPS360 belongs to Delisys.
- Any work-history date that differs from section 3.3, including "June 2023" as the start of my software work and "Present" on Vedha, Delisys, Vajra Global or Avant Data.
- KodSpot as an employer, or titles such as Founder, CEO or Sole Proprietor, in the experience timeline, CV or profile data. Product domains such as kodspot.in may still be linked as the address of a system.
- The figures "50+ locations", "100+ daily operational teams" and "99.9% uptime SLO".
- A count of years of experience.
- "Semi-finalist" for India's Got Talent, and any Scrum Master title or Certified ScrumMaster credential.
- Troy IT Consultancy and HDFC Bank.
- The old email address kishanthorat111@outlook.com.

## 5. Verification before you push

Run all of these and fix every failure. Do not weaken, skip or edit a gate or a test to make it pass. If a gate's fixture or allow-list legitimately encodes an old fact, update that fact and say so in the phase log.

1. `npm ci`, Prettier check, typecheck (`astro check` and `tsc`), and a full `npm run build`.
2. Every built-output gate in `scripts/` and `ci.yml`: copy, links, HTML validation, WCAG 2.2 AA contrast, confidential parity against `docs/CV_SOURCE.md`, machine/human parity (`profile.json` against the pages), fast lane, stations, `gate:policy`, `gate:release`, and `verify:live`.
3. Lighthouse CI on the home page and the flagship case study: accessibility 1.0; performance, best practices and SEO at least 0.95.
4. Layout at 320, 375, 414, 768, 1024, 1280 and 1440 px on `/`, `/experience/`, `/about/`, `/cv/` and each `/systems/*` page: no horizontal scroll, no clipped or overlapping text, no broken timeline now that it has five entries in two groups. Use the repository's Playwright scripts and capture screenshots at 375 px and 1280 px for the phase log.
5. Performance budgets from `CLAUDE.md` still hold (static page weight and client JavaScript).
6. Search the built `dist/` for every string in section 4 and confirm zero matches.
7. Compare the experience entries in `dist/api/profile.json`, the `/cv/` page text and the regenerated `cv.pdf`: five roles, identical titles, organisations and dates.

## 6. Ship and confirm

1. Commit in Conventional Commits style with explanatory bodies, merge to `main`, push.
2. Wait for GitHub Actions CI to finish green and for Cloudflare Workers Builds to deploy.
3. Fetch the live site and confirm: `https://kishanthorat.com/`, `/experience/`, `/cv/`, `/cv.pdf`, `/api/profile.json` and `/llms.txt` return 200 and show the new facts; the security headers are still present.
4. If the live site is wrong or a check fails after deploy, revert the merge on `main`, push, and report what happened.

## 7. Report back

Finish with a short report: files changed, each decision you made where section 3 and the repository disagreed, gate and Lighthouse results, the screenshots taken, the live-site checks, and anything left open for me.
