import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findLegacyPreloads, findNgEntries, patchIndex, versionJson } from './patch-legacy-index.mjs';

const LEGACY = `<!DOCTYPE html>
<html>
<head>
<title>{{ 'label.heading.mifosxclient' | translate }}</title>
</head>
<body>
<script type='text/javascript' data-main="scripts/loader.1d57fea8.js" src='bower_components/requirejs/require.js'></script>
</body>
</html>`;

test('replaces the RequireJS entry with an inert placeholder and the Angular bundles', () => {
  const out = patchIndex(LEGACY, 'abc123');
  assert.match(out, /<script type="text\/x-mifos-legacy" data-main="scripts\/loader.1d57fea8.js" data-src="bower_components\/requirejs\/require.js"><\/script>/);
  assert.match(out, /<script src="ng\/polyfills.js\?v=abc123" type="module"><\/script>/);
  assert.match(out, /<script src="ng\/main.js\?v=abc123" type="module"><\/script>/);
  assert.doesNotMatch(out, /<script type='text\/javascript' data-main=/);
});

test('adds the build marker to <head>', () => {
  assert.match(patchIndex(LEGACY, 'abc123'), /<head>\n {4}<meta name="build" content="abc123">/);
});

test('preloads require.js, the legacy loader and the given legacy scripts once each', () => {
  const out = patchIndex(LEGACY, 'abc123', ['bower_components/angular/angular.min.js', 'bower_components/requirejs/require.js']);
  const hrefs = [...out.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, [
    'bower_components/requirejs/require.js',
    'scripts/loader.1d57fea8.js',
    'bower_components/angular/angular.min.js',
  ]);
  assert.ok(out.indexOf('rel="preload"') < out.indexOf('</head>'));
});

test('finds the built legacy scripts to preload, skipping missing ones', () => {
  const root = mkdtempSync(join(tmpdir(), 'mifos-preload-'));
  for (const f of ['scripts/controllers/controllers.a128cc9a.js', 'scripts/controllers/other.js', 'bower_components/angular/angular.min.js']) {
    mkdirSync(join(root, f, '..'), { recursive: true });
    writeFileSync(join(root, f), '');
  }
  assert.deepEqual(findLegacyPreloads(root), ['scripts/controllers/controllers.a128cc9a.js', 'bower_components/angular/angular.min.js']);
});

test('fails when the RequireJS entry is missing', () => {
  assert.throws(() => patchIndex('<html><head></head><body></body></html>', 'x'), /RequireJS entry not found/);
});

test('refuses to patch twice', () => {
  assert.throws(() => patchIndex(patchIndex(LEGACY, 'a') + LEGACY.slice(LEGACY.indexOf('<script')), 'b'), /already patched/);
});

test('writes version.json with the build identity', () => {
  assert.deepEqual(JSON.parse(versionJson('abc123', '22.3.0', '1.8.3')), {
    app: 'mifos-community-app', commit: 'abc123', angular: '22.3.0', angularjs: '1.8.3',
  });
});

test('uses content-hashed Angular entry names as-is (no query), so lazy chunks share one main', () => {
  const out = patchIndex(LEGACY, 'abc123', [], { main: 'main-ABC123.js', polyfills: 'polyfills-XYZ.js' });
  assert.match(out, /<script src="ng\/polyfills-XYZ.js" type="module"><\/script>/);
  assert.match(out, /<script src="ng\/main-ABC123.js" type="module"><\/script>/);
  assert.doesNotMatch(out, /main-ABC123\.js\?v=/);
});

test('finds the hashed entry files in <site>/ng', () => {
  const root = mkdtempSync(join(tmpdir(), 'mifos-entries-'));
  mkdirSync(join(root, 'ng'));
  for (const f of ['main-ABC123.js', 'polyfills-XYZ.js', 'chunk-QQ.js']) writeFileSync(join(root, 'ng', f), '');
  assert.deepEqual(findNgEntries(root), { main: 'main-ABC123.js', polyfills: 'polyfills-XYZ.js' });
  assert.deepEqual(findNgEntries(mkdtempSync(join(tmpdir(), 'mifos-empty-'))), { main: null, polyfills: null });
});
