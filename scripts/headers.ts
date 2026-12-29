/** Writes dist/_headers after the build, with the hash of every inline script. */
import { readFile, writeFile } from 'node:fs/promises';
import { buildHeaders } from '../src/lib/headers';

const pages = await Promise.all([...new Bun.Glob('**/*.html').scanSync('dist')].map((f) => readFile(`dist/${f}`, 'utf8')));
if (!pages.length) throw new Error('dist has no pages: run astro build first');
const headers = buildHeaders(pages);
const long = headers.split('\n').find((l) => l.length > 2000);
if (long) throw new Error('A header is over the 2,000 characters Cloudflare Pages accepts, and it would be dropped');
await writeFile('dist/_headers', headers);
