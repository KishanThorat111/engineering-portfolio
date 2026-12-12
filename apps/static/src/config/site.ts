/**
 * Site-wide verified facts. Every value here traces to docs/CV_SOURCE.md —
 * this file is the single place contact identity lives, so a correction is one
 * edit, not a hunt.
 */
export const SITE = {
  name: 'Kishan Thorat',
  /** The LinkedIn and CV headline, verbatim (CV_SOURCE.md, Dec 2026). */
  role: 'Software Engineer | Full-Stack and AI Automation',
  /** Locked one-sentence claim — blueprint §1. Wording change requires an amendment. */
  claim: 'I design, build, and operate production systems.',
  /**
   * Blueprint §1's sub-line, restated from the Dec 2026 CV summary: the
   * positioning is the engineer, not the products, and experience is dated
   * ("since 2022"), never counted in years.
   */
  subline:
    'Software engineer across the full stack and AI automation since 2022: production web ' +
    'applications, business workflows automated with n8n and LLM APIs, and a multi-tenant ' +
    'hospital platform taken from first commit to daily production use as its only engineer.',
  email: 'contact@kishanthorat.com',
  /*
   * There is deliberately no phone number here.
   *
   * It lives in content/print-contact.json, which nothing under src/ imports,
   * so no page can render it and it never reaches the built HTML. The PDF
   * script injects it at print time instead. An earlier version hid it with a
   * print-only CSS class, which kept it out of sight but left it in the page
   * source for anything harvesting contact details. Do not add it back here.
   */
  linkedin: 'https://www.linkedin.com/in/kishanthorat',
  github: 'https://github.com/KishanThorat111',
  repo: 'https://github.com/KishanThorat111/engineering-portfolio',
  location: 'Belagavi (Belgaum), Karnataka, India',
  /** Traces to the CV's availability line. */
  availability: 'Available immediately · remote from India, or relocating to the UK, UAE or US',
  openTo: 'Software Engineer, Full-Stack, Forward Deployed Engineer and AI automation roles',
  languages: ['English (CEFR C1, assessed by Ecctis UK)', 'Hindi', 'Marathi', 'Kannada'],
} as const;

/**
 * Hero status chips — blueprint §2, Home section 1. Restated Dec 2026: the
 * menu platform is no longer live, so the old "1 live with billing" chip
 * would be false. Dates, not counts of years.
 */
export const STATUS_CHIPS = [
  'Full-stack · AI automation',
  'Software engineer since 2022',
  'Hospital platform live since Mar 2026',
  'Available immediately',
] as const;
