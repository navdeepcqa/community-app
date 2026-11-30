import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patchIndex, versionJson } from './patch-legacy-index.mjs';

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
