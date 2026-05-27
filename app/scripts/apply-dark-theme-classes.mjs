#!/usr/bin/env bun
/**
 * Mechanical dark-mode Tailwind additions for non-Paper app screens.
 * Skips app/app/request and app/app/offer (paper-frozen).
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const APP_DIR = new URL('../app/', import.meta.url).pathname;
const SKIP_PREFIXES = ['request/', 'offer/'];

const REPLACEMENTS = [
  [/className="flex-1 bg-cream-50"(?! dark:)/g, 'className="flex-1 bg-cream-50 dark:bg-dark-bg"'],
  [
    /className="flex-1 bg-cream-50 (?![^"]*dark:bg)/g,
    'className="flex-1 bg-cream-50 dark:bg-dark-bg ',
  ],
  [/className="flex-1 bg-cream-50 px-/g, 'className="flex-1 bg-cream-50 dark:bg-dark-bg px-'],
  [/text-primary-600"(?! dark:)/g, 'text-primary-600 dark:text-dark-primary"'],
  [/text-primary-700"(?! dark:)/g, 'text-primary-700 dark:text-dark-primary"'],
  [/text-gray-800"(?! dark:)/g, 'text-gray-800 dark:text-dark-primary"'],
  [/text-gray-700"(?! dark:)/g, 'text-gray-700 dark:text-dark-primary"'],
  [/text-gray-600"(?! dark:)/g, 'text-gray-600 dark:text-dark-secondary"'],
  [/text-gray-500"(?! dark:)/g, 'text-gray-500 dark:text-dark-tertiary"'],
  [/text-gray-400"(?! dark:)/g, 'text-gray-400 dark:text-dark-tertiary"'],
  [/bg-white(?! dark:)/g, 'bg-white dark:bg-dark-surface'],
  [/border-gray-200(?! dark:)/g, 'border-gray-200 dark:border-dark-border'],
  [/border-gray-300(?! dark:)/g, 'border-gray-300 dark:border-dark-border'],
  [/bg-gray-100(?! dark:)/g, 'bg-gray-100 dark:bg-dark-muted'],
  [/bg-gray-50(?! dark:)/g, 'bg-gray-50 dark:bg-dark-muted'],
  [/bg-primary-50(?! dark:)/g, 'bg-primary-50 dark:bg-dark-muted'],
  [/bg-accent-100(?! dark:)/g, 'bg-accent-100 dark:bg-dark-muted'],
  [/text-accent-700"(?! dark:)/g, 'text-accent-700 dark:text-dark-primary"'],
  [/border-primary-600(?! dark:)/g, 'border-primary-600 dark:border-dark-primary'],
  [/border-2 border-primary-600/g, 'border-2 border-primary-600 dark:border-dark-primary'],
];

async function walk(dir, files = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const rel = path.slice(APP_DIR.length);
    if (entry.isDirectory()) {
      if (SKIP_PREFIXES.some((p) => rel.startsWith(p))) continue;
      await walk(path, files);
    } else if (entry.name.endsWith('.tsx')) {
      if (SKIP_PREFIXES.some((p) => rel.startsWith(p))) continue;
      files.push(path);
    }
  }
  return files;
}

const files = await walk(APP_DIR);
let changed = 0;

for (const file of files) {
  const original = await readFile(file, 'utf8');
  let next = original;
  for (const [pattern, replacement] of REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  if (next !== original) {
    await writeFile(file, next);
    changed += 1;
    console.log('updated', file.slice(APP_DIR.length));
  }
}

console.log(`Done. ${changed} files updated.`);
