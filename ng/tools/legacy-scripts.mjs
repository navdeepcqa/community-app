#!/usr/bin/env node
// Ordered list of the legacy AngularJS libraries and sources that the Angular CLI bundles as global scripts
// (slice S0b: replaces RequireJS/almond, app/scripts/loader*.js and mifosXComponents*.js).
//
// The order reproduces the production RequireJS load order (shim dependencies first, then mifosX.js, the services
// listed in mifosXComponents, routes/initialTasks/webstorage-configuration and the Grunt `concat` globs for
// models, filters, directives and controllers). Every file is a plain script that registers itself on the global
// `mifosX` object or an AngularJS module, so concatenation order only has to respect those dependencies.
//
// Usage: node tools/legacy-scripts.mjs --write   (updates the "scripts" of angular.json)
//        node tools/legacy-scripts.mjs --check   (exit 1 when angular.json is out of date)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Paths are relative to the Angular workspace, which is the repository root since slice S0b.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const APP = 'app/scripts';

// Libraries before the application code (same versions as the S0a Bower build; see vendor/README.md).
export const LIBRARIES = [
  'ng/src/legacy/ckeditor-basepath.js',
  'node_modules/underscore/underscore-min.js',
  'node_modules/ng-file-upload/dist/ng-file-upload-shim.min.js',
  'node_modules/jquery/dist/jquery.min.js',
  `${APP}/modules/chosen.jquery.min.js`,
  'node_modules/angular/angular.min.js',
  'ng/vendor/d3/3.3.13/d3.min.js',
  'node_modules/ckeditor4/ckeditor.js',
  'node_modules/q/q.js',
  'node_modules/angular-route/angular-route.min.js',
  'node_modules/angular-resource/angular-resource.min.js',
  'node_modules/angular-translate/dist/angular-translate.min.js',
  `${APP}/modules/notificationWidget.js`,
  'node_modules/angular-ui-bootstrap/dist/ui-bootstrap.js',
  'node_modules/ng-file-upload/dist/ng-file-upload.min.js',
  'ng/vendor/angular-webstorage/0.14.0/angular-webstorage.min.js',
  'ng/vendor/ng-idle/0.3.5/angular-idle.min.js',
  `${APP}/modules/datepicker.js`,
  `${APP}/modules/configurations.js`,
  'node_modules/angular-sanitize/angular-sanitize.min.js',
  `${APP}/modules/localstorage.js`,
  `${APP}/modules/csv.js`,
  `${APP}/modules/KeyboardManager.js`,
  'node_modules/angular-dynamic-locale/tmhDynamicLocale.min.js',
  'ng/vendor/webcam-directive/3.2.1/webcam.min.js',
  'ng/vendor/angular-utils-pagination/0.9.1/dirPagination.min.js',
  `${APP}/modules/angular-wizard.js`,
  'node_modules/ng-scrollbar/dist/ng-scrollbar.min.js',
  'node_modules/angular-translate-loader-static-files/angular-translate-loader-static-files.min.js',
  'ng/vendor/nvd3/1.1.15-beta/nv.d3.min.js',
  'node_modules/angular-ui-bootstrap/dist/ui-bootstrap-tpls.js',
  `${APP}/modules/angularjs-nvd3-directives.js`,
];

// Services in the order mifosXComponents.js requested them.
export const SERVICES = [
  'ResourceFactoryProvider',
  'HttpServiceProvider',
  'AuthenticationService',
  'SessionManager',
  'Paginator',
  'UIConfigService',
  'NotificationResponseHeaderProvider',
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (name.endsWith('.js')) out.push(path);
  }
  return out;
}

/** All global scripts, relative to the workspace root, in load order. */
export function legacyScripts(ngRoot = ROOT) {
  const rel = (p) => relative(ngRoot, p).split('\\').join('/');
  const app = join(ngRoot, APP);
  return [
    ...LIBRARIES,
    `${APP}/mifosX.js`,
    ...SERVICES.map((s) => `${APP}/services/${s}.js`),
    `${APP}/routes.js`,
    `${APP}/initialTasks.js`,
    `${APP}/webstorage-configuration.js`,
    ...['models', 'filters', 'directives', 'controllers'].flatMap((group) => walk(join(app, group)).map(rel)),
  ];
}

function readAngularJson(ngRoot) {
  return JSON.parse(readFileSync(join(ngRoot, 'angular.json'), 'utf8'));
}

export function configuredScripts(ngRoot = ROOT) {
  return readAngularJson(ngRoot).projects['mifos-ng'].architect.build.options.scripts ?? [];
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const expected = legacyScripts();
  if (process.argv.includes('--write')) {
    const json = readAngularJson(ROOT);
    json.projects['mifos-ng'].architect.build.options.scripts = expected.map((input) => ({
      input,
      bundleName: 'scripts',
      inject: false,
    }));
    const text = JSON.stringify(json, null, 2);
    writeFileSync(join(ROOT, 'angular.json'), text.endsWith('\n') ? text : text + '\n');
    console.log(`angular.json: ${expected.length} legacy scripts`);
  } else {
    const actual = configuredScripts().map((s) => (typeof s === 'string' ? s : s.input));
    const same = JSON.stringify(actual) === JSON.stringify(expected);
    console.log(same ? `angular.json in sync (${expected.length} scripts)` : 'angular.json scripts are out of date: run node tools/legacy-scripts.mjs --write');
    process.exit(same ? 0 : 1);
  }
}
