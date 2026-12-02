import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { convert } = require('./legacy-port/conv.js');

const out = (html) => { const r = convert(html); return typeof r === 'string' ? r : r.out; };

test('keeps the legacy ng-model attribute as a plain attribute next to the Angular binding', () => {
  const html = out('<input type="text" id="name" ng-model="formData.name">');
  assert.match(html, / ng-model="formData\.name"/);
  assert.match(html, /\[ngModel\]=/);
});

test('keeps data-ng-model with its original name', () => {
  const html = out('<select data-ng-model="optlang" ng-options="l as l.name for l in langs"></select>');
  assert.match(html, / data-ng-model="optlang"/);
});

test('keeps the legacy chosen attribute next to [mifosChosen] (test tools detect Chosen selects by it)', () => {
  const html = out('<select id="officeId" chosen="offices" ng-model="formData.officeId" ng-options="o.id as o.name for o in offices"></select>');
  assert.match(html, / chosen="offices"/);
  assert.match(html, /\[mifosChosen\]="[^"]*offices"/);
});

test('a repeated ng-model control keeps its legacy name attribute in the DOM', () => {
  const html = out('<form><div ng-repeat="r in rows"><input name="fromPeriod" ng-model="r.fromPeriod"></div></form>');
  assert.match(html, /\[attr\.name\]="'fromPeriod'"/);
  assert.match(html, /\[name\]="'fromPeriod_' \+ \$index"/);
});
