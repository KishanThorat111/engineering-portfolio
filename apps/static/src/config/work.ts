import { SITE } from './site';

export const WORK = {
  title: 'Selected work — ' + SITE.name + ' · Software Engineer',
  description:
    'Engineering case studies by Kishan Thorat. Follow a hospital dashboard memory fix, duplicate payment handling and a pre-launch maintenance platform.',
  catalogue: '/work/#recordings',
  replay:
    'These five recordings show a demo API in action. The public control plane is retired. Automated tests replay the requests and compare the results with each recording.',
  disclosure:
    'The demonstration plane is physically separate from the production systems. It is a DEMO and must not be reported as one of those systems.',
} as const;

export const CHAPTERS: Record<string, string> = {
  'hospital-operations': 'Clinical Operations',
  'menu-platform': 'Digital Menu',
  'electrical-platform': 'Electrical Maintenance',
};

// Different destinations from the case studies. Recorded exchanges live
// in the existing demo app and are never evidence of a customer deployment.
export const RECORDINGS = [
  { label: 'A cross-tenant read refused', href: '/live/isolation/' },
  { label: 'SQL or a language model?', href: '/live/ai/' },
  { label: 'A repeated payment', href: '/live/payments/' },
  { label: 'Reused photo evidence', href: '/live/fraud/' },
  { label: 'A burst of requests', href: '/live/limits/' },
] as const;
