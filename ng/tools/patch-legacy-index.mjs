#!/usr/bin/env node
// Turns the legacy production index.html (Grunt output) into the hybrid host page (spec MIFOS-NG-MIGRATION §5 P1, slice S0a):
//  - the RequireJS <script data-main=... src=...require.js> becomes an inert placeholder that Angular loads itself
//    (ng/src/app/legacy-loader.ts), so zone.js and Angular always start first;
//  - adds the Angular bundles and a build marker (<meta name="build">);
//  - preloads require.js, the legacy loader and the largest legacy scripts, so they download while Angular
//    downloads and boots (execution order is unchanged; slice S0a.1, regressions 58/62/237);
//  - writes version.json next to the page.
// Usage: node patch-legacy-index.mjs <index.html> <commit> <angularVersion> <angularjsVersion>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const REQUIRE_TAG = /<script[^>]*data-main=["']([^"']+)["'][^>]*src=["']([^"']*require(?:\.min)?\.js)["'][^>]*>\s*<\/script>/i;

// Legacy scripts RequireJS fetches before the login form renders, largest first (Grunt output names; hashed ones as patterns).
export const LEGACY_PRELOADS = [
  { dir: 'scripts/controllers', name: /^controllers\.[0-9a-f]+\.js$/ },
  'bower_components/ckeditor/ckeditor.js',
  'bower_components/nvd3/nv.d3.min.js',
  'bower_components/angular/angular.min.js',
  'scripts/modules/angularjs-nvd3-directives.js',
  'bower_components/d3/d3.min.js',
  'bower_components/angular-bootstrap/ui-bootstrap-tpls.min.js',
  'bower_components/angular-bootstrap/ui-bootstrap.min.js',
  'bower_components/jquery/dist/jquery.min.js',
  { dir: 'scripts', name: /^routes-initialTasks-webstorage-configuration\.[0-9a-f]+\.js$/ },
  'scripts/services/ResourceFactoryProvider.js',
  { dir: 'scripts/directives', name: /^directives\.[0-9a-f]+\.js$/ },
];

/** Resolves LEGACY_PRELOADS against the built site in `root`; entries that do not exist are skipped. */
export function findLegacyPreloads(root, list = LEGACY_PRELOADS) {
  const out = [];
  for (const entry of list) {
    if (typeof entry === 'string') {
      if (existsSync(join(root, entry))) out.push(entry);
      continue;
    }
    const dir = join(root, entry.dir);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (entry.name.test(name)) out.push(`${entry.dir}/${name}`);
    }
  }
  return out;
}

export function patchIndex(html, commit, preloads = []) {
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
  const loader = /\.js$/.test(main) ? main : `${main}.js`;
  const links = [src, loader, ...preloads.filter((p) => p !== src && p !== loader)]
    .map((href) => `\n    <link rel="preload" as="script" href="${href}">`)
    .join('');
  out = out.replace(/<head[^>]*>/i, (h) => `${h}\n    ${meta}${links}`);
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
  const preloads = findLegacyPreloads(dirname(indexPath));
  writeFileSync(indexPath, patchIndex(readFileSync(indexPath, 'utf8'), commit, preloads));
  writeFileSync(join(dirname(indexPath), 'version.json'), versionJson(commit, angular, angularjs));
  console.log(`patched ${indexPath} (commit ${commit}, angular ${angular}, angularjs ${angularjs}, ${preloads.length} legacy preloads)`);
}
