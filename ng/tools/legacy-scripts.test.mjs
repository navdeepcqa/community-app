import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configuredScripts, legacyScripts } from './legacy-scripts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const scripts = legacyScripts();

function appJs(dir = join(ROOT, 'app/scripts')) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? appJs(path) : name.endsWith('.js') ? [path] : [];
  });
}

test('angular.json bundles exactly the ordered legacy script list', () => {
  assert.deepEqual(configuredScripts().map((s) => (typeof s === 'string' ? s : s.input)), scripts);
});

test('every legacy script exists and appears once', () => {
  for (const s of scripts) assert.ok(existsSync(join(ROOT, s)), `missing ${s}`);
  assert.equal(new Set(scripts).size, scripts.length);
});

test('libraries load before AngularJS modules, and the app after its libraries', () => {
  const at = (s) => scripts.indexOf(s);
  assert.ok(at('node_modules/jquery/dist/jquery.min.js') < at('node_modules/angular/angular.min.js'), 'jQuery before AngularJS');
  assert.ok(at('ng/src/legacy/ckeditor-basepath.js') < at('node_modules/ckeditor4/ckeditor.js'), 'CKEditor base path first');
  assert.ok(at('ng/vendor/d3/3.3.13/d3.min.js') < at('ng/vendor/nvd3/1.1.15-beta/nv.d3.min.js'), 'd3 before nvd3');
  const mifosX = at('app/scripts/mifosX.js');
  assert.ok(scripts.slice(0, mifosX).every((s) => !s.startsWith('app/scripts/') || s.startsWith('app/scripts/modules/')));
  assert.ok(at('app/scripts/services/SessionManager.js') > mifosX);
  assert.ok(scripts.filter((s) => s.startsWith('app/scripts/controllers/')).every((s) => at(s) > at('app/scripts/routes.js')));
});

test('every legacy app source is bundled (no file forgotten)', () => {
  const bundled = new Set(scripts);
  const missing = appJs()
    .map((p) => p.slice(ROOT.length + 1))
    .filter((p) => !bundled.has(p));
  assert.deepEqual(missing, []);
});

test('no legacy source still uses RequireJS', () => {
  for (const file of appJs()) {
    if (file.endsWith('.min.js')) continue;
    assert.doesNotMatch(readFileSync(file, 'utf8'), /^\s*(define|require)\s*\(\s*\[/m, file);
  }
});

test('every function the AngularJS injector calls carries explicit annotations', () => {
  const files = appJs().filter((f) => !f.endsWith('.min.js'));
  execFileSync(process.execPath, [join(ROOT, 'ng/tools/annotate-legacy-di.mjs'), '--check', ...files], { stdio: 'pipe' });
});
