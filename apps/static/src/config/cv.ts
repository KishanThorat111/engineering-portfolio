/**
 * CV content — transcribed from docs/CV_SOURCE.md (Dec 2026 CV).
 *
 * Structured rather than written straight into the page so that /cv, the
 * generated PDF, and the machine layer read one source and cannot drift apart
 * (constitution rule 10). The PDF is printed from the rendered page, so site
 * and PDF state identical facts by construction.
 *
 * The roles are NOT here. Since Dec 2026 /cv renders the `experience`
 * collection — the same entries /experience and /api/profile.json read — so
 * the five roles' titles, organisations and dates exist once, and the web CV,
 * the PDF, the timeline and the machine layer cannot disagree about them.
 *
 * Constitutional edits to the source wording, all narrowing:
 *
 * 1. Figures carry absolute date qualifiers ("as of Nov 2026"), rule 2. A
 *    qualifier narrows a claim, so it stays inside "never exceeds CV wording".
 * 2. "UK clients" in the Delisys entry reads "UK customers": "clients" is on
 *    the banned identity list, enforced against built output.
 */

export const CV_PROFILE =
  'Software engineer working across the full stack and AI automation since 2022. Builds, ' +
  'tests and maintains production web applications with Node.js, React, Next.js, TypeScript, ' +
  'PostgreSQL and MongoDB on Azure, AWS and GCP, and automates business workflows with n8n and ' +
  'LLM APIs. Day-to-day strengths: fixing defects, shipping features, code audits, release ' +
  'testing and documentation. Took a multi-tenant hospital platform from first commit to daily ' +
  'production use as its only engineer. Works remotely with UK teams.';

/** The two experience groups, in the CV's order. */
export const CV_GROUPS = [
  { id: 'professional', title: 'Professional experience' },
  { id: 'freelance', title: 'Freelance experience' },
] as const;

/**
 * Background before software. Not on the Dec 2026 CV, so /cv does not print
 * it; /experience and /about use it as the career-transfer story.
 */
export const CV_EARLIER_CAREER =
  'Earlier career (2018–2022): operations supervision (Ace Comfort Solutions) and teaching ' +
  '(KLE International School) alongside a distance master’s degree, before a full-time ' +
  'transition into software engineering in 2022.';

export const CV_SKILLS: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'Languages', value: 'JavaScript, TypeScript, Python, SQL, HTML, CSS' },
  {
    label: 'Backend',
    value:
      'Node.js, Fastify, Express.js, REST APIs, JWT authentication, role-based access control, Prisma, Zod',
  },
  {
    label: 'Frontend',
    value: 'React, Next.js, Angular, Tailwind CSS, Vite, Progressive Web Apps (offline-first)',
  },
  {
    label: 'Databases',
    value: 'PostgreSQL (including row-level security), MongoDB, Redis, SQLite',
  },
  {
    label: 'Cloud and DevOps',
    value:
      'Microsoft Azure, AWS (EC2, S3, SES), Google Cloud Platform (Compute Engine, Vertex AI), Cloudflare (R2, Workers, Tunnel), Docker, Docker Compose, GitHub Actions CI/CD, Caddy, Linux',
  },
  {
    label: 'AI and automation',
    value:
      'n8n (self-hosted, queue mode), LLM integration (Google Gemini, OpenAI, Azure OpenAI, Claude), AI chatbots on WhatsApp and Telegram, Claude Code, GitHub Copilot, Model Context Protocol (MCP)',
  },
  {
    label: 'Testing and quality',
    value: 'Playwright, integration and regression testing, API testing with Postman, code audits',
  },
  {
    label: 'Practices and tools',
    value: 'multi-tenant SaaS, Agile, Git, GitHub, Jira, Confluence, technical documentation',
  },
];

export const CV_EDUCATION: ReadonlyArray<{
  qualification: string;
  institution: string;
  period: string;
  note?: string;
}> = [
  {
    qualification: 'Bachelor of Engineering (B.E.), Electrical and Electronics Engineering',
    institution: 'Angadi Institute of Technology and Management (VTU)',
    period: '2014 – 2018',
    note: 'Assessed by Ecctis as comparable to a UK Bachelor (Honours) degree.',
  },
  {
    qualification: 'Master of Science (M.Sc.), Yoga',
    institution: 'Annamalai University',
    period: '2020 – 2022',
  },
];

/**
 * Certifications appear here as a single line and nowhere else on the site.
 * Blueprint §3.4 removes the certificate wall entirely: at the level being
 * claimed, certificates are metadata, and foregrounding them lowers the
 * perceived level rather than raising it.
 */
export const CV_CERTIFICATIONS =
  'DevOps Professional Certificate (PagerDuty) · Docker Foundations Professional Certificate ' +
  '(Docker) · JavaScript Foundations Professional Certificate (Mozilla) · Career Essentials in ' +
  'GitHub (GitHub) · Career Essentials in Generative AI (Microsoft)';
