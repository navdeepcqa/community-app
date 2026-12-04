import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapClasses, transformTemplate, transformTs } from './bs5-codemod.mjs';

const t = (html) => transformTemplate(html).code;

test('simple class renames keep every other attribute untouched', () => {
  const src = '<button id="save" name="save" ng-model="x" class="btn btn-default pull-right" (click)="go()">Save</button>';
  assert.equal(t(src), '<button id="save" name="save" ng-model="x" class="btn btn-outline-secondary float-end" (click)="go()">Save</button>');
});

test('grid: xs columns, offsets and push/pull', () => {
  assert.deepEqual(mapClasses(['col-xs-6', 'col-sm-offset-2', 'col-xs-offset-1', 'col-md-push-3']), ['col-6', 'offset-sm-2', 'offset-1']);
});

test('form-horizontal: form-group becomes a row and control-label a column label', () => {
  const out = t('<form class="form-horizontal"><div class="form-group"><label class="control-label col-sm-2">A</label><div class="col-sm-3"><input class="form-control input-sm" name="a"></div></div></form>');
  assert.equal(out, '<form><div class="row mb-3"><label class="col-form-label text-sm-end col-sm-2">A</label><div class="col-sm-3"><input class="form-control form-control-sm" name="a"></div></div></form>');
});

test('outside form-horizontal: form-group and control-label', () => {
  assert.equal(t('<div class="form-group"><label class="control-label">A</label></div>'), '<div class="mb-3"><label class="form-label">A</label></div>');
});

test('select.form-control becomes form-select, sizes follow the element', () => {
  assert.equal(t('<select id="s" class="form-control input-sm"><option value="number:1">A</option></select>'), '<select id="s" class="form-select form-select-sm"><option value="number:1">A</option></select>');
});

test('orphan columns: parent becomes a gutterless row; non-column children of rows', () => {
  const out = t('<div class="toolbar"><h4 class="col-md-8">T</h4><div class="col-md-4"><a class="btn pull-right">x</a></div></div>');
  assert.equal(out, '<div class="toolbar row mx-0"><h4 class="col-md-8">T</h4><div class="col-md-4"><a class="btn float-end">x</a></div></div>');
  const out2 = t('<div class="row"><h4>T</h4><button class="btn pull-right">b</button><mifos-x></mifos-x></div>');
  assert.equal(out2, '<div class="row"><h4 class="px-0">T</h4><button class="btn float-end col-auto ms-auto">b</button><mifos-x class="col-auto px-0"></mifos-x></div>');
});

test('table cells keep their widths and are not wrapped in rows', () => {
  assert.equal(t('<tr><td class="col-sm-2">a</td></tr>'), '<tr><td class="col-sm-2">a</td></tr>');
});

test('panels, wells, labels and badges', () => {
  assert.equal(t('<div class="panel panel-default"><div class="panel-heading"><h4 class="panel-title">x</h4></div><div class="panel-body">y</div></div>'),
    '<div class="card border"><div class="card-header"><h4 class="card-title">x</h4></div><div class="card-body">y</div></div>');
  assert.equal(t('<div class="card well">x</div>'), '<div class="card card-body mb-4">x</div>');
  assert.equal(t('<div class="well">x</div>'), '<div class="card card-body bg-light mb-4">x</div>');
  assert.equal(t('<span class="label label-success">ok</span>'), '<span class="badge bg-success">ok</span>');
  assert.equal(t('<span class="badge">3</span>'), '<span class="badge bg-secondary rounded-pill">3</span>');
});

test('lists: breadcrumb, pagination, tabs and dropdowns', () => {
  assert.equal(t('<ul class="breadcrumb"><li><a href="#/x">x</a></li><li class="active">y</li></ul>'),
    '<ul class="breadcrumb"><li class="breadcrumb-item"><a href="#/x">x</a></li><li class="active breadcrumb-item">y</li></ul>');
  assert.equal(t('<ul class="pagination"><li><a href="">1</a></li></ul>'), '<ul class="pagination"><li class="page-item"><a href="" class="page-link">1</a></li></ul>');
  assert.equal(t('<ul class="nav nav-tabs"><li class="active"><a href="">t</a></li></ul>'), '<ul class="nav nav-tabs"><li class="active nav-item"><a href="" class="nav-link">t</a></li></ul>');
  assert.equal(t('<ul class="dropdown-menu pull-right"><li><a href="#/a">a</a></li><li class="divider"></li></ul>'),
    '<ul class="dropdown-menu dropdown-menu-end"><li><a href="#/a" class="dropdown-item">a</a></li><li class="dropdown-divider"></li></ul>');
});

test('collapse/fade "in" becomes "show"; a lone "in" token is kept', () => {
  assert.equal(t('<div class="collapse in">x</div><div class="in">y</div>'), '<div class="collapse show">x</div><div class="in">y</div>');
});

test('bindings: [class.x] names and [ngClass] object keys', () => {
  assert.equal(t('<i [class.pull-right]="a" [ngClass]="{\'hidden\': b, \'btn-default\': c}"></i>'), '<i [class.float-end]="a" [ngClass]="{\'d-none\': b, \'btn-outline-secondary\': c}"></i>');
});

test('interpolated tokens are kept and reported', () => {
  const r = transformTemplate('<div class="col-xs-{{n}} pull-left"></div>');
  assert.equal(r.code, '<div class="col-xs-{{n}} float-start"></div>');
  assert.equal(r.warnings.length, 1);
});

test('angular syntax with ">" in attribute values and control flow blocks', () => {
  const src = '@if (a > b) {<span [class.hide]="x > 1" class="pull-left">{{ a > b }}</span>}';
  assert.equal(t(src), '@if (a > b) {<span [class.d-none]="x > 1" class="float-start">{{ a > b }}</span>}');
});

test('inline templates in TypeScript; idempotent', () => {
  const src = "@Component({ selector: 'x', template: `<div class=\"well\"></div>` })";
  const once = transformTs(src).code;
  assert.equal(once, "@Component({ selector: 'x', template: `<div class=\"card card-body bg-light mb-4\"></div>` })");
  assert.equal(transformTs(once).code, once);
  const page = '<form class="form-horizontal"><div class="form-group"><label class="control-label col-sm-2">A</label><div class="col-sm-3"><select class="form-control"></select></div><span>x</span></div></form>';
  const a = t(page);
  assert.equal(t(a), a);
});

test('single-quoted inline templates and [class.in] on a collapse', () => {
  const src = "template: '<div role=\"tablist\" class=\"panel-group\"><div class=\"panel-collapse collapse\" [class.in]=\"open\"></div></div>',";
  assert.equal(transformTs(src).code, "template: '<div role=\"tablist\" class=\"accordion\"><div class=\"panel-collapse collapse\" [class.show]=\"open\"></div></div>',");
});

test('btn-xs becomes btn-sm with the btn-xs size modifier (idempotent)', () => {
  assert.equal(t('<a class="btn btn-default btn-xs">x</a>'), '<a class="btn btn-outline-secondary btn-sm btn-xs">x</a>');
  assert.equal(t('<a class="btn btn-sm btn-xs">x</a>'), '<a class="btn btn-sm btn-xs">x</a>');
});
