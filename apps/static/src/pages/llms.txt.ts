/** The public reader guide shares project and replay data with /work/ and the profile. */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { STATUS_LABELS } from '../schemas/constitution';
import { SITE } from '../config/site';
import { RECORDINGS, WORK } from '../config/work';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('llms.txt requires the site origin');
  const systems = (await getCollection('systems')).sort((a, b) => a.data.order - b.data.order);
  const url = (path: string) => new URL(path, site).href;
  const systemLines = systems
    .map(({ id, data }) => {
      const status = STATUS_LABELS[data.status].label;
      return `- ${url('/systems/' + id + '/')}\n  ${data.title} — ${status} (${data.statusDetail})\n  ${data.summary.replace(/\s+/g, ' ')}\n  ${data.limitations.map((item) => item.limitation).join(' ')}`;
    })
    .join('\n');
  const body = `# ${SITE.name}

> ${SITE.claim}

${SITE.role}. ${SITE.subline}

Located in ${SITE.location}. ${SITE.availability}. Open to ${SITE.openTo}.

## Reading guide

- ${url('/')} — interactive clinical architecture model. This is a local interaction.
- ${url('/work/')} — selected work, case studies and the recording catalogue.
- ${url('/systems/')} — comparison of deployment status and limitations.
- ${url('/experience/')} — professional and freelance roles with dates.
- ${url('/engineering/')} — selected decisions and lessons.
- ${url('/about/')} — career history.
- ${url('/cv/')} — web CV. PDF at ${url('/cv.pdf')}.
- ${url('/api/profile.json')} — structured profile, schemaVersion 1.

## Case studies

${systemLines}

Preserve dates and limitations when quoting a result. The hospital launched without an automated suite. By Oct 2026 tests verified roles and hospital isolation. One hospital was served as of Dec 2026. User totals, revenue and uptime are unpublished. A test count describes an audit, not customer usage.

## Demonstration provenance

${WORK.replay} ${WORK.disclosure}

The recording catalogue at ${url(WORK.catalogue)} links to the individual recordings under ${url('/live/')}.
${RECORDINGS.map((item) => '- ' + url(item.href) + ' — ' + item.label).join('\n')}

The path /v1/demonstrations belongs to the retired control plane. It is unavailable on the public portfolio. The local QR pairing demonstration uses synthetic requests and is separate from the recordings. Live measurement on /work/ refers only to timing measured by the visitor's browser for that page.

## Contact

- ${SITE.email}
- ${SITE.linkedin}
- ${SITE.github}
- ${SITE.repo}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
