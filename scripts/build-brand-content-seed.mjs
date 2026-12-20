#!/usr/bin/env node
// Builds an idempotent upsert for public.sos_brand_content from src/content/sosLexicon.js,
// so the database mirrors exactly what the website publishes.
//
// Usage: node scripts/build-brand-content-seed.mjs > /tmp/seed.sql
// Approval fields are only set where a human decision exists (see APPROVALS).

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(resolve(root, 'src/content/sosLexicon.js'), 'utf8');
const L = await import('data:text/javascript,' + encodeURIComponent(src));

const HANDOFF = 'founder handoff 2026-11-11 (SUPERHEROS Brand Authority P0)';
const slug = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const rows = [];
rows.push({ content_key: 'definition:superheros', kind: 'definition', title: 'SUPERHEROS — official definition', canonical_url: `${L.SITE}/superheros/`, status: 'approved', approved_by: HANDOFF,
  body: { text: L.OFFICIAL_DEFINITION, singular: L.TERM.singular, plural: L.TERM.plural, part_of_speech: L.TERM.partOfSpeech, pronunciation: L.TERM.pronunciation, ipa: L.TERM.ipa, origin: L.TERM.origin, usage_examples: L.TERM.usage, usage_notes: L.TERM.usageNotes, core_services: L.CORE_SERVICES } });
rows.push({ content_key: 'definition:civillian', kind: 'definition', title: 'CIVILLIAN — official definition', canonical_url: `${L.SITE}/civillian/`, status: 'approved', approved_by: 'founder instruction 2026-12-16', body: { text: L.CIVILLIAN_DEFINITION, singular: L.CIVILLIAN_TERM.singular, plural: L.CIVILLIAN_TERM.plural, part_of_speech: L.CIVILLIAN_TERM.partOfSpeech, origin: L.CIVILLIAN_TERM.origin, usage_examples: L.CIVILLIAN_TERM.usage, usage_notes: L.CIVILLIAN_TERM.usageNotes } });
rows.push({ content_key: 'definition:sos', kind: 'definition', title: 'S.O.S. / SOS — official brand definition', canonical_url: `${L.SITE}/sos/`, status: 'in_review', approved_by: null, body: { text: L.SOS_DEFINITION, alternate_name: L.SOS_TERM.alternateName, expansion: L.SOS_TERM.expansion, part_of_speech: L.SOS_TERM.partOfSpeech, usage_examples: L.SOS_TERM.usage, usage_notes: L.SOS_TERM.usageNotes } });
for (const t of L.TAGLINES) rows.push({ content_key: `tagline:${slug(t)}`, kind: 'tagline', title: t, canonical_url: null, status: 'approved', approved_by: HANDOFF, body: { text: t, use: 'campaign title / social line' } });
rows.push({ content_key: 'boilerplate:disclosure', kind: 'boilerplate', title: 'Knowledge Hub disclosure', canonical_url: `${L.SITE}/wiki/`, status: 'in_review', approved_by: null, body: { text: L.DISCLOSURE } });
for (const a of L.ARTICLES) rows.push({ content_key: `wiki:${a.slug}`, kind: 'wiki_article', title: a.title, canonical_url: `${L.SITE}/wiki/${a.slug}/`, status: 'in_review', approved_by: null,
  body: { meta_title: a.metaTitle, description: a.description, summary: a.summary, category: a.category, lead: a.lead, sections: a.sections, faq: a.faq || [], related: a.related, sources: a.sources, published: a.published || L.PUBLISHED, updated: a.updated || L.UPDATED } });
const VIDEO_DOC = 'https://claude.ai/artifact/9VXbwXWdcK2w3BDEnmwgKi';
for (const [title, seconds, cta] of [
  ['THE CITY HAS SUPERHEROS', 30, '/superheros/'],
  ['THEY DON’T FLY. THEY PULL UP.', 15, '/app/'],
  ['WHAT IS A SUPERHERO?', 30, '/superheros/'],
  ['EVERY CITY NEEDS SUPERHEROS', 20, '/hero/apply/'],
  ['STRANDED? CALL A SUPERHERO', 15, '/app/'],
]) rows.push({ content_key: `video:${slug(title)}`, kind: 'video_package', title, canonical_url: null, status: 'draft', approved_by: null,
  body: { duration_seconds: seconds, cta_path: cta, script_and_storyboard_doc: VIDEO_DOC, render_status: 'not_started', notes: 'Live-action recommended; generative video for previs only. Needs budget, cast releases, permits and final-cut brand QA.' } });
rows.push({ content_key: 'wiki:index', kind: 'wiki_article', title: 'S.O.S. Knowledge Hub', canonical_url: `${L.SITE}/wiki/`, status: 'in_review', approved_by: null, body: { lexicon: L.LEXICON, glossary: L.GLOSSARY } });

const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `$json$${JSON.stringify(v)}$json$::jsonb`;
const values = rows.map((r) => `(${q(r.content_key)}, ${q(r.kind)}, ${q(r.title)}, ${j(r.body)}, ${q(r.canonical_url)}, ${q(r.status)}, ${q(r.approved_by)}, ${r.approved_by ? 'now()' : 'null'}, 'src/content/sosLexicon.js', 'claude')`).join(',\n');

process.stdout.write(`insert into public.sos_brand_content (content_key, kind, title, body, canonical_url, status, approved_by, approved_at, source_repo_path, updated_by) values
${values}
on conflict (content_key) do update set title = excluded.title, body = excluded.body, canonical_url = excluded.canonical_url, source_repo_path = excluded.source_repo_path, updated_by = excluded.updated_by;
`);
