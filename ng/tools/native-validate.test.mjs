import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * AngularJS never adds `novalidate` to a <form>, Angular's NgForm always does. A migrated form therefore has to say what
 * the original did: `novalidate` where the original had it, `ngNativeValidate` (keeps the browser's own required/pattern/
 * email/number check and blocks the submit) where the original did not. The only <form> elements allowed to have neither
 * are the login screens: the original login view is a `<div ng-form>`, not a <form> element, so it never had a native check.
 */
const APP = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'src', 'app');
const LOGIN_ONLY = new Set(['login/login.components.ts']);
const NOT_TEMPLATES = new Set(['shared/wizard.component.ts', 'shared/form-validate.component.ts']); // doc comments only

function* sources(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* sources(p);
    else if (/\.(html|ts)$/.test(e.name) && !e.name.endsWith('.spec.ts')) yield p;
  }
}

test('every <form> in a template declares novalidate or ngNativeValidate', () => {
  const offenders = [];
  let seen = 0;
  for (const file of sources(APP)) {
    const rel = relative(APP, file);
    if (LOGIN_ONLY.has(rel) || NOT_TEMPLATES.has(rel)) continue;
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/<form(?=[\s>])[^>]*>/g)) {
      seen++;
      if (!/\bnovalidate\b|\bngNativeValidate\b/.test(m[0])) offenders.push(`${rel}:${text.slice(0, m.index).split('\n').length}`);
    }
  }
  assert.ok(seen > 200, `expected to scan the app's forms, saw ${seen}`);
  assert.deepEqual(offenders, []);
});

test('the wizard step forms that gate Next (FD/RD Terms, Settings) are native-validated', () => {
  for (const f of ['savings/fixed-deposit/newapplication.html', 'savings/recurring-deposit/newapplication.html']) {
    const text = readFileSync(join(APP, 'features', f), 'utf8');
    for (const name of ['Terms', 'Settings']) {
      const tag = text.match(new RegExp(`<form[^>]*name="${name}"[^>]*>`))?.[0];
      assert.ok(tag, `${f} ${name}`);
      assert.match(tag, /\bngNativeValidate\b/, `${f} ${name}`);
      assert.doesNotMatch(tag, /\bnovalidate\b/, `${f} ${name}`);
    }
  }
});
