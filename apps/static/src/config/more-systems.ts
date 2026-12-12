/**
 * The "also built" strip — blueprint §4.4, on /experience only.
 *
 * These are compact cards with no case-study pages behind them, which is why
 * they are config rather than entries in the `systems` collection: adding them
 * there would put them on /systems and on Home beside three platforms that
 * carry full case studies, blurring exactly the distinction the strip exists
 * to draw. They are real work, and they are not the same claim.
 *
 * Dec 2026: the strip follows the CV's "Systems and projects" table
 * (docs/CV_SOURCE.md), each with the status it was checked at. Praxis is here
 * rather than a case study because the case-study schema requires a knowledge
 * base, sourced limitations and measured figures that do not exist for it yet.
 * Domains are plain text, never links: the portfolio does not route a reader
 * to pages it does not control.
 *
 * The festival app is framed as a community project because that is what it
 * is. Presenting it as anything else would be the sort of small inflation this
 * site is built to avoid.
 */
export interface MoreSystem {
  title: string;
  summary: string;
  stack: string[];
  /** The state it was in when checked, with its date. */
  status?: string;
  /** Set where the work is community rather than commercial. */
  community?: boolean;
}

export const MORE_SYSTEMS: readonly MoreSystem[] = [
  {
    title: 'Praxis — digital lab journal for colleges',
    status:
      'Six releases in Dec 2026 · demo at praxis-demo.kodspot.app · college pilot not started',
    summary:
      'Built for KLE Hotel Management. The specification and architecture are mine; it was built with AI-assisted development under my review.',
    stack: ['React', 'TypeScript', 'Fastify', 'PostgreSQL row-level security', 'AWS EC2, S3, SES'],
  },
  {
    title: 'AI business apps on self-hosted n8n',
    status: 'Live in production since Nov 2026 · chat.kodspot.online',
    summary:
      'A website chatbot, CV screening and a marketing tool, running on n8n in queue mode with PostgreSQL and Redis.',
    stack: ['n8n', 'AWS EC2', 'PostgreSQL', 'Redis'],
  },
  {
    title: 'AI ordering and billing bots on Telegram',
    status: 'Built Jul to Sep 2025 for UK businesses',
    summary: 'Ordering and billing bots on Telegram for UK businesses, built on Google Gemini.',
    stack: ['Python', 'Google Gemini', 'Docker', 'GitHub Actions'],
  },
  {
    title: 'Festival donations app',
    summary:
      'An offline-capable, multilingual donations app built for my community’s Ganesh Chaturthi festival, with fuzzy matching so a donor recorded slightly differently is still recognised as the same person.',
    stack: ['Progressive web app', 'Vanilla JS'],
    community: true,
  },
] as const;
