import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findBundles, patchIndex, versionJson } from './patch-legacy-index.mjs';

const PAGE = `<!DOCTYPE html>
<html>
<head>
<title>{{ 'label.heading.mifosxclient' | translate }}</title>
<link href="styles/fontawesome.css" rel="stylesheet"/>
<link href="styles.css" rel="stylesheet"/>
</head>
<body>
<script src="polyfills.js" type="module"></script>
<script src="main.js" type="module"></script>
</body>
</html>`;

test('adds the build marker and a main.js module preload to <head>', () => {
  const out = patchIndex(PAGE, 'abc123');
  assert.match(out, /<head>\n {4}<meta name="build" content="abc123">\n {4}<link rel="modulepreload" href="main.js\?v=abc123">/);
});

test('cache-busts every CLI bundle with the commit and keeps their order', () => {
  const out = patchIndex(PAGE, 'abc123');
  assert.match(out, /<link href="styles.css\?v=abc123" rel="stylesheet"\/>/);
  const order = [...out.matchAll(/<script src="([^"?]+)\?v=abc123"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['polyfills.js', 'main.js']);
  assert.doesNotMatch(out, /scripts\.js/);
  assert.match(out, /href="styles\/fontawesome.css"/);
});

test('fails when a bundle is not referenced', () => {
  assert.throws(() => patchIndex(PAGE.replace('<script src="main.js" type="module"></script>', ''), 'x'), /does not reference main.js/);
});

test('refuses to patch twice', () => {
  assert.throws(() => patchIndex(patchIndex(PAGE, 'a'), 'b'), /already patched/);
});

test('writes version.json with the build identity', () => {
  assert.deepEqual(JSON.parse(versionJson('abc123', '22.3.0')), {
    app: 'mifos-community-app', commit: 'abc123', angular: '22.3.0', hybrid: false, build: 'angular-cli',
  });
});

test('references content-hashed bundles as-is (no ?v=), so lazy chunks share one main', () => {
  const files = { 'polyfills.js': 'polyfills-AAA.js', 'main.js': 'main-CCC.js', 'styles.css': 'styles-DDD.css' };
  const out = patchIndex(PAGE, 'abc123', files);
  assert.match(out, /<script src="polyfills-AAA.js" type="module"><\/script>/);
  assert.match(out, /<script src="main-CCC.js" type="module"><\/script>/);
  assert.match(out, /<link href="styles-DDD.css" rel="stylesheet"\/>/);
  assert.match(out, /<link rel="modulepreload" href="main-CCC.js">/);
  assert.doesNotMatch(out, /\?v=/);
});

test('finds hashed bundles in the site folder, falling back to plain names', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mifos-bundles-'));
  for (const f of ['main-CCC.js', 'polyfills.js', 'chunk-X.js']) writeFileSync(join(dir, f), '');
  assert.deepEqual(findBundles(dir), { 'polyfills.js': 'polyfills.js', 'main.js': 'main-CCC.js', 'styles.css': null });
  mkdirSync(join(dir, 'sub'));
});
