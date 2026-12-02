import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertExpr, convertTemplate, safeNav, splitPipes } from './ngjs-template-convert.mjs';

test('safe navigation and filters → pipes', () => {
  assert.equal(safeNav('a.b.c'), 'a?.b?.c');
  assert.equal(safeNav("x.y + 'a.b' + 1.5"), "x?.y + 'a.b' + 1.5");
  assert.deepEqual(splitPipes("a || b | translate"), ['a || b', 'translate']);
  assert.equal(convertExpr("d.date | DateFormat").out, 'd?.date | dateFormat');
});

test('directives become Angular bindings with the same markup', () => {
  const { html } = convertTemplate(
    `<form name="f" rc-submit="submit()"><input id="n" name="n" ng-model="formData.name" required/>` +
      `<form-validate valattributeform="f" valattribute="n"/><a href="" ng-click="go()">x</a>` +
      `<div ng-show="show" has-permission="CREATE_{{t}}"></div><li ng-repeat="r in rows | filter:q">{{r.name}}</li></form>`,
  );
  assert.match(html, /\(ngSubmit\)="f\.valid && \(submit\(\)\)" #f="ngForm"/);
  assert.match(html, /\[ngModel\]="formData\?\.name" \(ngModelChange\)="formData\.name = \$event"/);
  assert.match(html, /<mifos-form-validate \[control\]="f\?\.controls\?\.\['n'\]" \[submitted\]="f\?\.submitted"><\/mifos-form-validate>/);
  assert.match(html, /\(click\)="\$event\.preventDefault\(\); go\(\); null"/);
  assert.match(html, /\[class\.ng-hide\]="!\(show\)"/);
  assert.match(html, /\[mifosHasPermission\]="'CREATE_' \+ \(t\)"/);
  assert.match(html, /\*ngFor="let r of rows \| ngjsFilter:q;/);
});

test('ng-options and empty option keep the AngularJS selection semantics', () => {
  const { html } = convertTemplate(
    `<select ng-model="formData.officeId" ng-options="o.id as o.name for o in offices"><option value="">--</option></select>`,
  );
  assert.match(html, /\[ngModel\]="\(formData\?\.officeId\) \?\? null"/);
  assert.match(html, /<option \[ngValue\]="null">--<\/option><option \*ngFor="let o of offices" \[ngValue\]="o\.id">\{\{ o\?\.name \}\}<\/option>/);
  assert.match(html, /\[compareWith\]="ngjsEq"/);
});

test('a nested <form> is dropped like the browser HTML parser does', () => {
  const { html } = convertTemplate(`<form name="a"><form class="x" ng-hide="y"><input/></form></form>`);
  assert.match(html, /<ng-container><input\s*\/?><\/ng-container><\/form>/);
  assert.doesNotMatch(html, /ng-hide/.source === 'x' ? /x/ : /\[class\.ng-hide\]/);
});

test('a stray <body> in a view is dropped, so the rows after it get the implicit <tbody>', async () => {
  const { postfix } = await import('./ngjs-template-postfix.mjs');
  const { html } = convertTemplate(`<table><thead><tr><th>a</th></tr></thead><body><tr><td>1</td></tr></body></table>`);
  assert.doesNotMatch(html, /<\/?body/);
  assert.match(postfix(html), /<\/thead><tbody><tr><td>1<\/td><\/tr><\/tbody><\/table>/);
});

test('post-fixes: clicks never cancel, implicit tbody, one ng-hide binding', async () => {
  const { postfix } = await import('./ngjs-template-postfix.mjs');
  const html = postfix(
    `<table><thead><tr><th>h</th></tr></thead><tr *ngFor="let r of rows"><td (click)="go()">x</td></tr></table>` +
      `<div [class.ng-hide]="!(a)" [class.ng-hide]="b"></div>`,
  );
  assert.match(html, /<\/thead><tbody><tr \*ngFor="let r of rows"><td \(click\)="go\(\); null">x<\/td><\/tr><\/tbody><\/table>/);
  assert.match(html, /<div \[class\.ng-hide\]="\(!\(a\)\) \|\| \(b\)"><\/div>/);
});

test('the legacy ng-model / data-ng-model attribute is kept verbatim for existing UI-test locators', () => {
  const { html } = convertTemplate(
    `<div id="systemUsers"><select ng-model="optlang" ng-options="l.name for l in langs"></select>` +
      `<input type="checkbox" ng-model="formData.sendPasswordToEmail"/><input data-ng-model="searchText"/>` +
      `<input ng-model="formDat[col].date"/></div>`,
  );
  assert.match(html, /<select ng-model="optlang" /);
  assert.match(html, /<input type="checkbox" ng-model="formData\.sendPasswordToEmail" /);
  assert.match(html, /<input data-ng-model="searchText" /);
  assert.match(html, /<input ng-model="formDat\[col\]\.date" \[ngModel\]=/);
});

test('the legacy chosen attribute is kept next to the Chosen directive', () => {
  const { html } = convertTemplate(`<select chosen="offices" ng-model="formData.officeId" ng-options="o.id as o.name for o in offices"></select>`);
  assert.match(html, /chosen="offices" \[mifosChosen\]=/);
});
