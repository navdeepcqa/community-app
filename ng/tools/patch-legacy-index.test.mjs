import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patchIndex, versionJson } from './patch-legacy-index.mjs';

const PAGE = `<!DOCTYPE html>
<html>
<head>
<title>{{ 'label.heading.mifosxclient' | translate }}</title>
<link href="styles/fontawesome.css" rel="stylesheet"/>
<link href="styles.css" rel="stylesheet"/>
</head>
<body>
<script src="polyfills.js" type="module"></script>
<script src="scripts.js" defer></script>
<script src="main.js" type="module"></script>
</body>
</html>`;

test('adds the build marker and a scripts.js preload to <head>', () => {
  const out = patchIndex(PAGE, 'abc123');
  assert.match(out, /<head>\n {4}<meta name="build" content="abc123">\n {4}<link rel="preload" as="script" href="scripts.js\?v=abc123">/);
});

test('cache-busts every CLI bundle with the commit and keeps their order', () => {
  const out = patchIndex(PAGE, 'abc123');
  assert.match(out, /<link href="styles.css\?v=abc123" rel="stylesheet"\/>/);
  const order = [...out.matchAll(/<script src="([^"?]+)\?v=abc123"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['polyfills.js', 'scripts.js', 'main.js']);
  assert.match(out, /<script src="scripts.js\?v=abc123" defer><\/script>/);
  assert.match(out, /href="styles\/fontawesome.css"/);
});

test('fails when a bundle is not referenced', () => {
  assert.throws(() => patchIndex(PAGE.replace('<script src="main.js" type="module"></script>', ''), 'x'), /does not reference main.js/);
});

test('refuses to patch twice', () => {
  assert.throws(() => patchIndex(patchIndex(PAGE, 'a'), 'b'), /already patched/);
});

test('writes version.json with the build identity', () => {
  assert.deepEqual(JSON.parse(versionJson('abc123', '22.3.0', '1.8.3')), {
    app: 'mifos-community-app', commit: 'abc123', angular: '22.3.0', angularjs: '1.8.3', build: 'angular-cli',
  });
});
