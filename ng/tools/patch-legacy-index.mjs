#!/usr/bin/env node
// Turns the legacy production index.html (Grunt output) into the hybrid host page (spec MIFOS-NG-MIGRATION §5 P1, slice S0a):
//  - the RequireJS <script data-main=... src=...require.js> becomes an inert placeholder that Angular loads itself
//    (ng/src/app/legacy-loader.ts), so zone.js and Angular always start first;
//  - adds the Angular bundles and a build marker (<meta name="build">);
//  - writes version.json next to the page.
// Usage: node patch-legacy-index.mjs <index.html> <commit> <angularVersion> <angularjsVersion>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const REQUIRE_TAG = /<script[^>]*data-main=["']([^"']+)["'][^>]*src=["']([^"']*require(?:\.min)?\.js)["'][^>]*>\s*<\/script>/i;

export function patchIndex(html, commit) {
  const match = html.match(REQUIRE_TAG);
  if (!match) {
    throw new Error('Legacy RequireJS entry not found in index.html');
  }
  if (html.includes('text/x-mifos-legacy')) {
    throw new Error('index.html is already patched');
  }
  const [tag, main, src] = match;
  const v = encodeURIComponent(commit);
  const replacement =
    `<script type="text/x-mifos-legacy" data-main="${main}" data-src="${src}"></script>\n` +
    `<script src="ng/polyfills.js?v=${v}" type="module"></script>\n` +
    `<script src="ng/main.js?v=${v}" type="module"></script>`;
  let out = html.replace(tag, replacement);
  const meta = `<meta name="build" content="${commit}">`;
  if (!/<head[^>]*>/i.test(out)) {
    throw new Error('<head> not found in index.html');
  }
  out = out.replace(/<head[^>]*>/i, (h) => `${h}\n    ${meta}`);
  return out;
}

export function versionJson(commit, angular, angularjs) {
  return JSON.stringify({ app: 'mifos-community-app', commit, angular, angularjs }, null, 2) + '\n';
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [indexPath, commit, angular, angularjs] = process.argv.slice(2);
  if (!indexPath || !commit || !angular || !angularjs) {
    console.error('usage: patch-legacy-index.mjs <index.html> <commit> <angularVersion> <angularjsVersion>');
    process.exit(2);
  }
  writeFileSync(indexPath, patchIndex(readFileSync(indexPath, 'utf8'), commit));
  writeFileSync(join(dirname(indexPath), 'version.json'), versionJson(commit, angular, angularjs));
  console.log(`patched ${indexPath} (commit ${commit}, angular ${angular}, angularjs ${angularjs})`);
}
