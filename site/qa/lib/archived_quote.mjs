// The author of an old manuscript and the current research guide have
// different voices. Only a verbatim rendering of a registered historical
// source may be treated as a quotation. A CSS class alone is insufficient.
import fs from 'node:fs';
import path from 'node:path';
import { digest, editions, readJSON } from '../../scripts/paper_editions.mjs';
import { sourceNote } from '../../content/research/archive.mjs';
import { manuscriptQuote } from '../../scripts/paper_reader.mjs';

export function archivedQuote(route, raw) {
  const slug = /^\/papers\/([a-z0-9-]+)\/read\/index\.html$/.exec(route)?.[1];
  if (!slug) return null;
  const dir = path.join(editions,slug);
  const record = path.join(dir,'edition.json');
  if (!fs.existsSync(record)) return null;
  const e = readJSON(record);
  if (e.profile !== 'archive') return null;
  const doc = e.files[0];
  if (!doc.file.endsWith('.md')) return null;
  const bytes = fs.readFileSync(path.join(dir,doc.file));
  const note = sourceNote(doc.sha256);
  if (!note || digest(bytes)!==doc.sha256) return null;
  const scope = `<p class="reading-annotation">${note}</p>`;
  if (!raw.includes(scope)) return null;
  const files = new Set(e.files.map(f=>f.file));
  // The reader suppresses a redundant source heading if it is also the
  // article title. Neither authors nor metadata may inject markup here.
  const title = bytes.toString().replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'')
    .match(/^\s*#\s+([^\r\n]+)\r?\n/)?.[1]?.trim();
  if (raw.split('class="reading-quotation"').length!==2) return null;
  for (const heading of new Set(['',title])) {
    const quote = manuscriptQuote(bytes.toString(),files,heading,doc.sha256);
    if (raw.includes(quote)) return quote;
  }
  return null;
}
