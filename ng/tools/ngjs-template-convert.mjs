#!/usr/bin/env node
// First-pass converter: legacy AngularJS view (app/views/**.html) → Angular template (S3 onward).
//
// It rewrites attributes and expressions mechanically so the migrated template keeps the exact legacy markup
// (ids, names, classes, labels → existing ContextQA locators keep working). What it cannot do safely is left with a
// `<!-- TODO(ngjs): … -->` marker for the hand-port. Conversions:
//   ng-repeat="x in list | filter:f | orderBy:'a'" → *ngFor="let x of (list | ngjsFilter:f | ngjsOrderBy:'a')"
//   ng-repeat="(k, v) in obj"                       → *ngFor="let __kv of (obj | ngjsEntries)" + TODO (k/v aliases)
//   ng-if → *ngIf, ng-show/ng-hide → [hidden], ng-class → [ngClass], ng-disabled → [disabled], ng-click → (click),
//   ng-submit → (ngSubmit), ng-change → (ngModelChange), ng-model → [(ngModel)] (+ standalone when no name),
//   ng-href/ng-src → href/src interpolation, ng-bind-html → [innerHTML], ng-checked/ng-required/ng-readonly/ng-selected,
//   has-permission → [mifosHasPermission], <api-validate> → <mifos-api-validate>, <form-validate> → <mifos-form-validate>,
//   filters in {{ }}: DateFormat → dateFormat, filter/orderBy/limitTo → ngjsFilter/ngjsOrderBy/ngjsLimitTo,
//   member access in read-only expressions gets `?.` (AngularJS expressions are undefined-safe, Angular's are not).
// Usage: node ngjs-template-convert.mjs <legacy.html> [out.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { postfix } from './ngjs-template-postfix.mjs';

const FILTER_MAP = {
  DateFormat: 'dateFormat',
  filter: 'ngjsFilter',
  orderBy: 'ngjsOrderBy',
  limitTo: 'ngjsLimitTo',
  translate: 'translate',
  number: 'ngjsNumber',
  date: 'ngjsDate',
  uppercase: 'uppercase',
  lowercase: 'lowercase',
  json: 'json',
  DotRemove: 'dotRemove',
  prettifyDataTableColumn: 'prettifyDataTableColumn',
  YesOrNo: 'ngjsYesOrNo',
};

/** Splits an expression on top-level `|` (not `||`), outside strings and brackets. */
export function splitPipes(expr) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (quote) {
      cur += c;
      if (c === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) depth--;
    if (c === '|' && depth === 0 && expr[i + 1] !== '|' && expr[i - 1] !== '|') {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  parts.push(cur);
  return parts.map((p) => p.trim());
}

/** Adds `?.` to member chains outside string literals: `a.b.c` → `a?.b?.c`. Leaves numbers and `?.` alone. */
export function safeNav(expr) {
  let out = '';
  let quote = null;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (quote) {
      out += c;
      if (c === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      out += c;
      continue;
    }
    if (c === '.' && i > 0 && /[\w$\])]/.test(expr[i - 1]) && /[A-Za-z_$]/.test(expr[i + 1] || '') && expr[i - 1] !== '?') {
      // not a decimal number like 1.5
      const before = out.match(/[\w$]+$/);
      if (before && /^\d+$/.test(before[0])) {
        out += c;
        continue;
      }
      out += '?.';
      continue;
    }
    out += c;
  }
  return out;
}

/** Converts an AngularJS expression with filters to an Angular one with pipes. `readOnly` adds safe navigation. */
export function convertExpr(expr, readOnly = true) {
  const todo = [];
  const clean = expr.replace(/^::/, '').trim();
  const [base, ...filters] = splitPipes(clean);
  let out = readOnly ? safeNav(base) : base;
  for (const f of filters) {
    const [name, ...args] = splitArgs(f);
    const mapped = FILTER_MAP[name];
    if (!mapped) todo.push(`unknown filter "${name}"`);
    const argText = args.map((a) => (readOnly ? safeNav(a) : a)).join(':');
    out = `(${out} | ${mapped || name}${argText ? ':' + argText : ''})`;
  }
  if (filters.length) out = out.replace(/^\((.*)\)$/s, '$1');
  return { out, todo };
}

/** Splits `name:arg1:arg2` on top-level colons. */
function splitArgs(f) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (let i = 0; i < f.length; i++) {
    const c = f[i];
    if (quote) {
      cur += c;
      if (c === quote && f[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) depth--;
    if (c === ':' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += c;
  }
  parts.push(cur.trim());
  return parts;
}

function convertRepeat(value) {
  const todo = [];
  let v = value.replace(/\s+track\s+by\s+.+$/, '');
  const kv = v.match(/^\s*\(\s*([\w$]+)\s*,\s*([\w$]+)\s*\)\s+in\s+(.+)$/);
  if (kv) {
    const { out } = convertExpr(kv[3]);
    todo.push(`ng-repeat (${kv[1]}, ${kv[2]}): use __kv.key / __kv.value`);
    return { attr: `*ngFor="let __kv of (${out} | ngjsEntries)"`, todo };
  }
  const m = v.match(/^\s*([\w$]+)\s+in\s+(.+)$/);
  if (!m) return { attr: `*ngFor="${value}"`, todo: ['ng-repeat not parsed'] };
  const { out, todo: t } = convertExpr(m[2]);
  return { attr: `*ngFor="let ${m[1]} of ${out}; let $index = index; let $first = first; let $last = last"`, todo: t };
}

const esc = (s) => s.replace(/"/g, "'");

/** Number of top-level member/index steps after the root identifier: `a.b` → 1, `a[x.y].c` → 2. */
function accessDepth(expr) {
  let depth = 0;
  let steps = 0;
  let quote = null;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '[') {
      if (depth === 0) steps++;
      depth++;
    } else if (c === ']') depth--;
    else if (c === '.' && depth === 0) steps++;
  }
  return steps;
}

let lastPaginate = null;

let tagName = '';

function convertAttr(rawName, value, attrs) {
  const todo = [];
  const name = /^data-ng-/i.test(rawName) ? rawName.slice(5) : rawName;
  const lower = name.toLowerCase();
  const val = value ?? '';
  const ro = (e) => {
    const r = convertExpr(e);
    todo.push(...r.todo);
    return esc(r.out);
  };
  switch (lower) {
    case 'ng-controller':
    case 'ng-cloak':
    case 'rc-attempt':
      return { out: '', todo };
    case 'ng-repeat': {
      const r = convertRepeat(val);
      return { out: r.attr, todo: r.todo };
    }
    case 'dir-paginate': {
      const m = (value ?? '').replace(/\s+track\s+by\s+.+$/, '').match(/^\s*([\w$]+)\s+in\s+(.+?)\|\s*itemsPerPage\s*:\s*([^|]+)$/);
      if (!m) return { out: `*ngFor="${value}"`, todo: ['dir-paginate not parsed'] };
      const src = convertExpr(m[2].trim().replace(/\|\s*$/, '')).out;
      lastPaginate = { src, per: m[3].trim() };
      return {
        out: `*ngFor="let ${m[1]} of (${src} | ngjsPage:pager.page:${m[3].trim()}); let $index = index"`,
        todo,
      };
    }
    case 'ng-autofocus':
    case 'autofocus':
      return { out: 'autofocus', todo };
    case 'ng-if':
      return { out: `*ngIf="${ro(val)}"`, todo };
    // ng-show/ng-hide toggle the same `ng-hide` class as AngularJS (display:none !important from angular-csp.css);
    // the `hidden` attribute would lose against Bootstrap rules such as `.btn {display: inline-block}`.
    case 'ng-show':
      return { out: `[class.ng-hide]="!(${ro(val)})"`, todo };
    case 'ng-hide':
      return { out: `[class.ng-hide]="${ro(val)}"`, todo };
    case 'ng-class':
      return { out: `[ngClass]="${ro(val)}"`, todo };
    case 'ng-style':
      return { out: `[ngStyle]="${ro(val)}"`, todo };
    case 'ng-disabled':
      // only form controls have a `disabled` property; elsewhere AngularJS sets the attribute
      return /^(input|select|textarea|button|fieldset|option|optgroup)$/i.test(tagName)
        ? { out: `[disabled]="${ro(val)}"`, todo }
        : { out: `[attr.disabled]="(${ro(val)}) ? 'disabled' : null"`, todo };
    case 'ng-checked':
      return { out: `[checked]="${ro(val)}"`, todo };
    case 'ng-selected':
      return { out: `[selected]="${ro(val)}"`, todo };
    case 'ng-required':
      return { out: `[required]="${ro(val)}"`, todo };
    case 'ng-readonly':
      return { out: `[readonly]="${ro(val)}"`, todo };
    case 'ng-bind':
      return { out: `[textContent]="${ro(val)}"`, todo };
    case 'ng-bind-html':
    case 'ng-bind-html-unsafe':
      return { out: `[innerHTML]="${ro(val)}"`, todo };
    case 'ng-href':
      return { out: `href="${val}"`, todo };
    case 'ng-src':
      return { out: `src="${val}"`, todo };
    case 'ng-click':
      return { out: `(click)="${esc(val)}"`, todo };
    case 'ng-dblclick':
      return { out: `(dblclick)="${esc(val)}"`, todo };
    case 'ng-submit':
      return { out: `(ngSubmit)="${esc(val)}"`, todo };
    case 'rc-submit': {
      // rc-submit (FormSubmitValidateDirective): marks the form attempted and calls the handler only when valid
      const form = attrs.find((a) => a.name.toLowerCase() === 'name')?.value;
      return { out: form ? `(ngSubmit)="${form}.valid && (${esc(val)})"` : `(ngSubmit)="${esc(val)}"`, todo };
    }
    case 'ng-change':
      return { out: `(ngModelChange)="${esc(val)}"`, todo: [] };
    case 'ng-blur':
      return { out: `(blur)="${esc(val)}"`, todo };
    case 'ng-keyup':
      return { out: `(keyup)="${esc(val)}"`, todo };
    case 'ng-model': {
      // ng-model on a non-control element (e.g. <div ng-model="x">) has no effect in AngularJS; Angular would need a
      // value accessor
      if (!/^(input|select|textarea)$/i.test(tagName)) return { out: '', todo };
      const standalone = !attrs.some((a) => a.name.toLowerCase() === 'name');
      const opts = standalone ? ` [ngModelOptions]="{standalone: true}"` : '';
      // keep the original attribute (exact name and value) as plain HTML: existing UI tests locate fields by it,
      // e.g. select[ng-model='optlang'] or input[data-ng-model='searchText']
      const legacyAttr = /[{}]/.test(val) ? '' : `${rawName}="${esc(val)}" `; // same rule as legacy-port/conv.js
      // deeper paths (`formDat[col].date`) may not exist yet: AngularJS reads them as undefined, Angular would throw
      if (accessDepth(val) >= 2) {
        return { out: legacyAttr + `[ngModel]="${esc(safeNav(val).replace(/\[/g, '?.['))}" (ngModelChange)="${esc(val)} = $event"` + opts, todo };
      }
      return { out: legacyAttr + `[(ngModel)]="${esc(val)}"` + opts, todo };
    }
    case 'ng-options':
      return { out: `data-ngjs-options="${esc(val)}"`, todo };
    case 'ng-init':
      return { out: '', todo: [`ng-init="${val}" → component`] };
    case 'ng-pattern': {
      const lit = val.match(/^\/(.*)\/([gimsuy]*)$/);
      if (lit) {
        const src = lit[1].replace(/\\/g, '\\\\').replace(/"/g, '\\&quot;');
        return { out: `[pattern]="rx(&quot;${src}&quot;)"`, todo };
      }
      return { out: `[pattern]="${ro(val)}"`, todo };
    }
    case 'ng-maxlength':
      return { out: `[ngjsMaxlength]="${ro(val)}"`, todo };
    case 'ng-minlength':
      return { out: `[ngjsMinlength]="${ro(val)}"`, todo };
    case 'chosen':
      // keep the legacy `chosen` attribute too (plain HTML): test tools detect Chosen-enhanced selects by it
      return { out: `chosen="${esc(val)}" [mifosChosen]="${ro(val)}"`, todo };
    case 'ng-switch': {
      const on = attrs.find((a) => a.name.toLowerCase() === 'on')?.value;
      const e = val || on || '';
      return { out: `[ngSwitch]="'' + (${ro(e)})"`, todo };
    }
    case 'on':
      return attrs.some((a) => /^(data-)?ng-switch$/i.test(a.name)) ? { out: '', todo } : { out: `on="${val}"`, todo };
    case 'ng-switch-when':
      return { out: `*ngSwitchCase="'${val}'"`, todo };
    case 'ng-switch-default':
      return { out: '*ngSwitchDefault', todo };
    case 'uib-tooltip':
    case 'tooltip':
      // ui-bootstrap tooltip → native title (same text on hover; Bootstrap 5 tooltips arrive with S10)
      return { out: `title="${val}"`, todo };
    case 'tooltip-append-to-body':
    case 'tooltip-placement':
      return { out: '', todo };
    case 'name': {
      // with ngModel, an interpolated `name` only feeds NgModel's input; keep the DOM attribute too (locators use it)
      const m = /^\{\{\s*([\s\S]*?)\s*\}\}$/.exec(val);
      if (m && attrs.some((a) => /^(data-)?ng-model$/i.test(a.name))) {
        return { out: `name="${val}" [attr.name]="${esc(m[1])}"`, todo };
      }
      return { out: `name="${val}"`, todo };
    }
    case 'has-permission': {
      // `has-permission="CREATE_{{tableName}}"` is interpolated before the legacy directive links
      const raw = attrs.find((a) => a.name.toLowerCase() === name.toLowerCase())?.rawValue ?? val;
      if (/\{\{/.test(raw)) {
        const expr = raw.split(/(\{\{[\s\S]*?\}\})/).filter(Boolean)
          .map((part) => (part.startsWith('{{') ? `(${part.slice(2, -2).trim()})` : `'${part}'`)).join(' + ');
        return { out: `[mifosHasPermission]="${esc(expr)}"`, todo };
      }
      return { out: `[mifosHasPermission]="'${val}'"`, todo };
    }
    case 'valattributeform':
    case 'valattribute':
      return { out: `${name}="${val}"`, todo };
    default:
      if (lower.startsWith('ng-')) return { out: `${name}="${val}"`, todo: [`unhandled ${name}`] };
      if (value === undefined) return { out: name, todo };
      return { out: `${name}="${val}"`, todo };
  }
}

const ATTR_RE = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

const FORM_PROPS = { invalid: 'invalid', valid: 'valid', dirty: 'dirty', pristine: 'pristine', touched: 'touched', error: 'errors', submitted: 'submitted' };

/** `form.field.$invalid` → `form?.controls?.['field']?.invalid`, `form.$valid` → `form?.valid` (template-driven NgForm). */
function convertFormState(text, forms) {
  // rc-submit's `rc.<form>.attempted` is the submitted flag of the form
  let out = text.replace(/\brc\?\.([\w$]+)\?\.attempted\b/g, '$1?.submitted');
  for (const f of forms) {
    out = out.replace(new RegExp(`\\b${f}(?:\\?)?\\.([\\w$]+)(?:\\?)?\\.\\$(invalid|valid|dirty|pristine|touched|error)\\b`, 'g'),
      (_m, field, prop) => `${f}?.controls?.['${field}']?.${FORM_PROPS[prop]}`);
    out = out.replace(/\?\.errors\?\.([\w$]+)/g, "?.errors?.['$1']");
    out = out.replace(new RegExp(`\\b${f}(?:\\?)?\\.\\$(invalid|valid|dirty|pristine|touched|error|submitted)\\b`, 'g'),
      (_m, prop) => `${f}?.${FORM_PROPS[prop]}`);
  }
  return out;
}

/**
 * AngularJS ngOptions treats an undefined/'' model as "nothing selected" (the `value=""` option shows) and writes null
 * when that option is picked. Angular's select builds the option key from the model value, so the model is read
 * through `?? null`, and assigned back before any ng-change handler runs.
 */
function ngjsSelectModel(attrText) {
  const m = attrText.match(/\[\(ngModel\)\]="([^"]+)"/);
  if (!m) return attrText;
  const target = m[1];
  const change = attrText.match(/\(ngModelChange\)="([^"]+)"/);
  let out = attrText.replace(m[0], `[ngModel]="(${target}) ?? null"`);
  if (change) {
    out = out.replace(change[0], `(ngModelChange)="${target} = $event; ${change[1]}"`);
  } else {
    out = out + ` (ngModelChange)="${target} = $event"`;
  }
  return out;
}

/** `<select data-ngjs-options="…">` → explicit options (AngularJS ngOptions forms `a as b for x in list` / `b for x in list`). */
function convertNgOptions(html, todos) {
  return html.replace(/<select([^>]*?)\sdata-ngjs-options="([^"]*)"([^>]*)>([\s\S]*?)<\/select>/g, (m, pre, expr, post, body) => {
    const e = expr.replace(/\s+track\s+by\s+.+$/, '');
    const mm = e.match(/^\s*(?:(.+?)\s+as\s+)?(.+?)(?:\s+group\s+by\s+(.+?))?\s+for\s+(?:([\w$]+)|\(\s*([\w$]+)\s*,\s*([\w$]+)\s*\))\s+in\s+(.+)$/);
    if (!mm) {
      todos.push('ng-options not parsed: ' + expr);
      return m;
    }
    const [, valueExpr, labelExpr, groupBy, item, k, v, list] = mm;
    if (groupBy) todos.push('ng-options group by: ' + expr);
    let opt;
    if (item) {
      const value = valueExpr ? convertExpr(valueExpr, false).out : item;
      opt = `<option *ngFor="let ${item} of ${convertExpr(list).out.replace(/"/g, "'")}" [ngValue]="${value.replace(/"/g, "'")}">{{ ${convertExpr(labelExpr).out.replace(/"/g, "'")} }}</option>`;
    } else {
      const map = (x) => x.replace(new RegExp(`\\b${k}\\b`, 'g'), '__kv.key').replace(new RegExp(`\\b${v}\\b`, 'g'), '__kv.value');
      opt = `<option *ngFor="let __kv of (${convertExpr(list).out.replace(/"/g, "'")} | ngjsEntries)" [ngValue]="${map(valueExpr || v)}">{{ ${map(labelExpr)} }}</option>`;
    }
    const placeholder = body.replace(/<option\s+value=""\s*>/g, '<option [ngValue]="null">');
    return `<select${ngjsSelectModel(pre + post)} [compareWith]="ngjsEq">${placeholder}${opt}</select>`;
  });
}

/**
 * A <form> nested in another <form> is dropped by the browser's HTML parser (with its attributes, e.g. ng-hide), so on
 * the baseline it never existed and its content belongs to the outer form. Angular templates would create it; mirror
 * the browser by replacing it with an <ng-container>.
 */
function dropNestedForms(html) {
  let out = '';
  let i = 0;
  let depth = 0;
  const inner = [];
  for (const m of html.matchAll(/<(\/?)form(?=[\s>])[^>]*>/g)) {
    out += html.slice(i, m.index);
    i = m.index + m[0].length;
    if (m[1]) {
      if (inner.length && inner[inner.length - 1] === depth) {
        inner.pop();
        out += '</ng-container>';
      } else {
        out += m[0];
      }
      depth--;
    } else {
      depth++;
      if (depth > 1) {
        inner.push(depth);
        out += `<!-- legacy nested <form> (dropped by the browser HTML parser, so it never existed on the baseline): ${m[0].slice(1, -1).replace(/--/g, '- -')} --><ng-container>`;
      } else {
        out += m[0];
      }
    }
  }
  return out + html.slice(i);
}

export function convertTemplate(html) {
  const todos = [];
  html = dropNestedForms(html);
  // a <body>/</body> inside a view (legacy typo for <tbody>) is ignored by the HTML parser: it never opens an element,
  // so the rows after it still get the implicit <tbody> (same rule as legacy-port/conv.js, found by S7)
  html = html.replace(/<\/?body\b[^>]*>/gi, '');
  const forms = [...html.matchAll(/<form[^>]*\sname=["']([\w$]+)["']/g)].map((m) => m[1]);
  lastPaginate = null;
  // unquoted attribute interpolations (placeholder={{x}}) get quotes first
  html = html.replace(/=\s*(\{\{[^}]*\}\})/g, '="$1"');
  // self-closed textarea/select/div are not valid in Angular templates
  html = html.replace(/<(textarea|select|div|span|a|i|button|label|form-validate|api-validate)(\s[^<>]*?)?\s*\/>/g, (_m, t, a) => `<${t}${a || ''}></${t}>`);
  // interpolations (text and attribute values alike)
  let out = html.replace(/\{\{([\s\S]*?)\}\}/g, (m, e) => {
    const r = convertExpr(e);
    todos.push(...r.todo.map((x) => `{{ }} ${x}`));
    return '{{ ' + r.out.replace(/"/g, "'") + ' }}';
  });
  // <script type="text/ng-template" id="x.html"> (uib-modal / ng-include templates) → <ng-template #x>
  out = out.replace(/<script\s+type=["']text\/ng-template["']\s+id=["']([^"']+)["']\s*>([\s\S]*?)<\/script>/g, (_m, id, body) =>
    `<ng-template #tpl_${id.replace(/\.html$/, '').replace(/[^\w$]/g, '_')} let-m>${body}</ng-template>`);
  out = out.replace(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g, (m, close, tag, rawAttrs, selfClose) => {
    let t = tag;
    if (t === 'api-validate') t = 'mifos-api-validate';
    if (t === 'dir-pagination-controls') {
      if (close) return '';
      const p = lastPaginate || { src: 'TODO', per: '15' };
      return `<mifos-pagination [page]="pager.page" [totalItems]="(${p.src.replace(/"/g, "'")})?.length || 0" [itemsPerPage]="${p.per}" (pageChange)="pager.page = $event"></mifos-pagination><!-- -->`;
    }
    if (t === 'form-validate') t = 'mifos-form-validate';
    if (close) return `</${t}>`;
    const attrs = [];
    for (const a of rawAttrs.matchAll(ATTR_RE)) {
      attrs.push({ name: a[1], value: a[2] ?? a[3] ?? a[4] });
    }
    let parts = [];
    if (t === 'mifos-form-validate') {
      const form = attrs.find((a) => a.name.toLowerCase() === 'valattributeform')?.value;
      const field = attrs.find((a) => a.name.toLowerCase() === 'valattribute')?.value;
      parts.push(`[control]="${form}?.controls?.['${field}']" [submitted]="${form}?.submitted"`);
      return `<${t} ${parts.join(' ')}>`;
    }
    if (t === 'mifos-api-validate') {
      return `<${t} [details]="errorDetails">`;
    }
    tagName = t;
    // <a href=""> is a no-op link in AngularJS (its `a` directive prevents navigation); without that it reloads the page
    if (t === 'a' && attrs.some((a) => a.name.toLowerCase() === 'href' && (a.value ?? '') === '')) {
      const click = attrs.find((a) => /^(data-)?ng-click$/i.test(a.name));
      if (click) click.value = '$event.preventDefault(); ' + click.value;
      else attrs.push({ name: 'ng-click', value: '$event.preventDefault()' });
    }
    const isDate = attrs.some((a) => a.name.toLowerCase() === 'datepicker-pop');
    if (isDate) parts.push('mifosDatePop');
    for (const a of attrs) {
      if (isDate) {
        const n = a.name.toLowerCase();
        if (n === 'datepicker-pop' || n === 'is-open' || n === 'sort') continue;
        if (n === 'min' || n === 'min-date') { parts.push(`[minDate]="${convertExpr(a.value || '').out}"`); continue; }
        if (n === 'max' || n === 'max-date') { parts.push(`[maxDate]="${convertExpr(a.value || '').out}"`); continue; }
      }
      // `value="{{…}}"` on a <select> has no effect with ng-options in AngularJS; in Angular it would fight ngModel
      const typeAttr = (attrs.find((x) => x.name.toLowerCase() === 'type')?.value || '').toLowerCase();
      if (a.name.toLowerCase() === 'value' && (t === 'select' || (attrs.some((x) => /^(data-)?ng-model$/i.test(x.name)) && /\{\{/.test(a.value || '') && typeAttr !== 'radio'))) continue;
      if (/:/.test(a.name) && !/^xlink:|^xml:/.test(a.name)) continue; // e.g. ui:sortable (no effect in the baseline)
      const r = convertAttr(a.name, a.value, attrs);
      if (r.out) parts.push(r.out);
      for (const td of r.todo) todos.push(`<${tag}> ${td}`);
    }
    // a <form name="x"> becomes a template reference so `x.controls` / `x.submitted` work like the legacy scope form
    if (t === 'form') {
      const nm = attrs.find((a) => a.name.toLowerCase() === 'name')?.value;
      if (nm && /^[A-Za-z_$][\w$]*$/.test(nm)) parts.push(`#${nm}="ngForm"`);
    }
    return `<${t}${parts.length ? ' ' + parts.join(' ') : ''}${selfClose ? ' /' : ''}>`;
  });
  out = convertNgOptions(out, todos);
  // static <select ng-model> with an empty `value=""` option: AngularJS selects that option for an undefined/null model
  out = out.replace(/<select((?:(?!compareWith)[^>])*?)\[\(ngModel\)\]="([^"]+)"([^>]*)>([\s\S]*?)<\/select>/g, (m, pre, target, post, body) => {
    if (!/<option[^>]*\svalue=""/.test(body) || /compareWith/.test(post)) return m;
    const attrs = pre + `[ngModel]="(${target}) ?? ''"` + post;
    const change = attrs.match(/\(ngModelChange\)="([^"]+)"/);
    const withChange = change
      ? attrs.replace(change[0], `(ngModelChange)="${target} = $event; ${change[1]}"`)
      : attrs + ` (ngModelChange)="${target} = $event"`;
    return `<select${withChange}>${body}</select>`;
  });
  out = convertFormState(out, forms);
  // every ngModel read is undefined-safe, like AngularJS expressions (writes only happen once the object exists)
  const safe = (e) => safeNav(e).replace(/(?<!\?\.)\[/g, '?.[');
  out = out.replace(/\[\(ngModel\)\]="([^"]+)"/g, (m, e) => (/[.[]/.test(e) ? `[ngModel]="${safe(e)}" (ngModelChange)="${e} = $event"` : m));
  out = out.replace(/\[ngModel\]="\(([^"]+?)\) \?\? (null|'')"/g, (m, e, d) => `[ngModel]="(${safe(e)}) ?? ${d}"`);
  out = postfix(out);
  return { html: out, todos };
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [src, dest] = process.argv.slice(2);
  const { html, todos } = convertTemplate(readFileSync(src, 'utf8'));
  const header = todos.length ? `<!-- TODO(ngjs): ${[...new Set(todos)].join(' | ')} -->\n` : '';
  if (dest) writeFileSync(dest, header + html);
  else process.stdout.write(header + html);
  if (todos.length) console.error(`${src}: ${new Set(todos).size} TODO`);
}
