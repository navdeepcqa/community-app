#!/usr/bin/env node
// Stamps the built host page with its build identity (spec MIFOS-NG-MIGRATION, slices S0a/S0b):
//  - adds the build marker <meta name="build" content="<git SHA>">;
//  - appends ?v=<SHA> to the CLI bundles referenced by app/index.html (polyfills.js, main.js, styles.css), because
//    the build keeps their file names stable (outputHashing "media");
//  - preloads main.js, the largest bundle, as a module so it downloads while the page is parsed (S11 B2: the classic
//    scripts.js bundle of global libraries is gone);
//  - writes version.json next to the page: { app, commit, angular, hybrid: false, build: "angular-cli" }
//    (S10: AngularJS is gone, so the `angularjs` field was dropped and `hybrid: false` added).
// Since S0b app/index.html already references the Angular CLI bundles; RequireJS is gone.
// Since S1 production builds use content-hashed names (outputHashing "all", e.g. main-3F2K7Q1A.js): the page then
// references the hashed files as-is, without ?v=. Lazy chunks import `./main-<hash>.js`; any other URL for the
// same file (such as main.js?v=…) would load and run Angular a second time.
// Usage: node patch-legacy-index.mjs <index.html> <commit> <angularVersion>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const BUNDLES = ['polyfills.js', 'main.js', 'styles.css'];

/**
 * The built file for each logical bundle name in `siteDir`: `main.js` → `main-<HASH>.js` when the build hashed it,
 * otherwise the logical name (null when neither exists).
 */
export function findBundles(siteDir) {
  const files = existsSync(siteDir) ? readdirSync(siteDir) : [];
  const out = {};
  for (const bundle of BUNDLES) {
    const [base, ext] = bundle.split('.');
    const hashed = files.find((f) => new RegExp(`^${base}-[A-Za-z0-9_]+\\.${ext}$`).test(f));
    out[bundle] = hashed ?? (files.includes(bundle) ? bundle : null);
  }
  return out;
}

/** `files` maps logical bundle names to built file names (see findBundles); hashed names get no ?v=. */
export function patchIndex(html, commit, files = {}) {
  if (html.includes('<meta name="build"')) {
    throw new Error('index.html is already patched');
  }
  const v = encodeURIComponent(commit);
  let out = html;
  for (const bundle of BUNDLES) {
    const ref = new RegExp(`((?:src|href)=")${bundle.replace('.', '\\.')}(")`);
    if (!ref.test(out)) {
      throw new Error(`index.html does not reference ${bundle}`);
    }
    const built = files[bundle];
    const target = built && built !== bundle ? built : `${bundle}?v=${v}`;
    out = out.replace(ref, `$1${target}$2`);
  }
  if (!/<head[^>]*>/i.test(out)) {
    throw new Error('<head> not found in index.html');
  }
  const head =
    `\n    <meta name="build" content="${commit}">` +
    `\n    <link rel="modulepreload" href="${files['main.js'] && files['main.js'] !== 'main.js' ? files['main.js'] : `main.js?v=${v}`}">`;
  return out.replace(/<head[^>]*>/i, (h) => h + head);
}

export function versionJson(commit, angular) {
  return JSON.stringify({ app: 'mifos-community-app', commit, angular, hybrid: false, build: 'angular-cli' }, null, 2) + '\n';
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [indexPath, commit, angular] = process.argv.slice(2);
  if (!indexPath || !commit || !angular) {
    console.error('usage: patch-legacy-index.mjs <index.html> <commit> <angularVersion>');
    process.exit(2);
  }
  writeFileSync(indexPath, patchIndex(readFileSync(indexPath, 'utf8'), commit, findBundles(dirname(indexPath))));
  writeFileSync(join(dirname(indexPath), 'version.json'), versionJson(commit, angular));
  console.log(`patched ${indexPath} (commit ${commit}, angular ${angular}, build angular-cli)`);
}
