#!/usr/bin/env node
// Stamps the built host page with its build identity (spec MIFOS-NG-MIGRATION, slices S0a/S0b):
//  - adds the build marker <meta name="build" content="<git SHA>">;
//  - appends ?v=<SHA> to the CLI bundles referenced by app/index.html (polyfills.js, scripts.js, main.js,
//    styles.css), because the build keeps their file names stable (outputHashing "media");
//  - preloads scripts.js, the largest bundle, so it downloads while the page is parsed;
//  - writes version.json next to the page: { app, commit, angular, angularjs, build: "angular-cli" }.
// Since S0b app/index.html already references the Angular CLI bundles; RequireJS is gone.
// Usage: node patch-legacy-index.mjs <index.html> <commit> <angularVersion> <angularjsVersion>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const BUNDLES = ['polyfills.js', 'scripts.js', 'main.js', 'styles.css'];

export function patchIndex(html, commit) {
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
    out = out.replace(ref, `$1${bundle}?v=${v}$2`);
  }
  if (!/<head[^>]*>/i.test(out)) {
    throw new Error('<head> not found in index.html');
  }
  const head =
    `\n    <meta name="build" content="${commit}">` +
    `\n    <link rel="preload" as="script" href="scripts.js?v=${v}">`;
  return out.replace(/<head[^>]*>/i, (h) => h + head);
}

export function versionJson(commit, angular, angularjs) {
  return JSON.stringify({ app: 'mifos-community-app', commit, angular, angularjs, build: 'angular-cli' }, null, 2) + '\n';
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
  console.log(`patched ${indexPath} (commit ${commit}, angular ${angular}, angularjs ${angularjs}, build angular-cli)`);
}
