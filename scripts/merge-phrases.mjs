#!/usr/bin/env node
// Merges phrase JSON files ({ "English": { ru, uk, es, de, fr, th } }) into src/i18n/phrases.<lang>.ts.
// Usage: node scripts/merge-phrases.mjs file1.json [file2.json ...]
// Existing translations are kept unless the JSON gives a new one. Keys are written with JSON escaping.
import { readFileSync, writeFileSync } from 'node:fs';

const LANGS = ['ru', 'uk', 'es', 'de', 'fr', 'th'];
const files = process.argv.slice(2);
if (!files.length) {
  console.error('usage: node scripts/merge-phrases.mjs <json...>');
  process.exit(1);
}

const incoming = {};
for (const f of files) {
  const data = JSON.parse(readFileSync(f, 'utf8'));
  for (const [en, tr] of Object.entries(data)) incoming[en] = { ...(incoming[en] ?? {}), ...tr };
}

let report = [];
for (const lang of LANGS) {
  const path = new URL(`../src/i18n/phrases.${lang}.ts`, import.meta.url);
  let src = readFileSync(path, 'utf8');
  const closing = src.lastIndexOf('};');
  let added = 0;
  let missing = [];
  const lines = [];
  for (const [en, tr] of Object.entries(incoming)) {
    const value = tr[lang];
    if (!value) {
      missing.push(en);
      continue;
    }
    const key = JSON.stringify(en);
    const line = `  ${key}: ${JSON.stringify(value)},`;
    const existing = src.indexOf(`\n  ${key}:`);
    if (existing >= 0) {
      const end = src.indexOf('\n', existing + 1);
      src = src.slice(0, existing + 1) + line + src.slice(end);
    } else {
      lines.push(line);
      added++;
    }
  }
  const at = src.lastIndexOf('};');
  src = src.slice(0, at) + lines.join('\n') + (lines.length ? '\n' : '') + src.slice(at);
  writeFileSync(path, src);
  report.push(`${lang}: +${added}${missing.length ? `, missing ${missing.length}: ${missing.slice(0, 5).join(' | ')}` : ''}`);
  void closing;
}
console.log(report.join('\n'));
