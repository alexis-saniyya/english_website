import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Load the real index.html markup into the jsdom document so integration
 * tests exercise the exact HTML that ships, minus its script tags.
 * Vitest runs from the project root, so index.html resolves from cwd.
 */
export function loadPage(): void {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const body = html.match(/<body>([\s\S]*)<\/body>/)?.[1];
  if (!body) throw new Error('Could not extract <body> from index.html');
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '');
  document.documentElement.className = 'js';
}
