// Every page has to follow the visitor's choice between the colourful and the classic view.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const pages = ['', 'demos/', 'tools/', 'writeups/'].flatMap((folder) =>
  readdirSync(new URL(folder || '.', root)).filter((name) => name.endsWith('.html')).map((name) => folder + name));

for (const page of pages) {
  test(`${page} has both views`, () => {
    const html = readFileSync(new URL(page, root), 'utf8');
    const classic = [...html.matchAll(/<link [^>]*data-view="classic"[^>]*>/g)];
    assert.ok(classic.some(([link]) => link.includes('/classic') || link.includes('assets/classic')), 'the classic stylesheet');
    // Without JavaScript the colourful view is the one that shows.
    assert.ok(classic.every(([link]) => link.includes('media="not all"')), 'classic stylesheets start switched off');
    // The script has to come after the stylesheets it switches, and before the page is drawn.
    const script = html.search(/<script src="[^"]*assets\/view\.js/);
    assert.ok(script > html.lastIndexOf('data-view="classic"') && script < html.indexOf('</head>'), 'view.js at the end of the head');
  });
}
