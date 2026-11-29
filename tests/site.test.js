// The showcase page copies the section list and the release file names: fail when they drift.
import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CHAPTERS, SECTIONS } from '../engine/asbuilt/sections.js';

const page = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

test('the page lists every section of the document, in both languages', () => {
  for (const { title } of [...CHAPTERS, ...SECTIONS].filter(x => x.id !== 'intro' && x.chapter !== 'intro')) {
    for (const lang of ['en', 'fr']) expect(page).toContain(`<span lang="${lang}">${escape(title[lang])}</span>`);
  }
  expect(page.match(/<li class="opt">/g).length).toBe(SECTIONS.filter(s => s.defaultEnabled === false).length);
});

test('the page links to files the release workflow publishes', () => {
  const build = readFileSync(new URL('../scripts/build.js', import.meta.url), 'utf8')
    + readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const files = [...page.matchAll(/releases\/latest\/download\/([\w.-]+)/g)].map(m => m[1]);
  expect(new Set(files).size).toBe(6);
  for (const f of files) expect(build).toContain(f.replace(/\.exe$|-Setup\.zip$/, '').replace('ultimate-asbuilt-', ''));
});
