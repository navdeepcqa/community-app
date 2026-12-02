// AngularJS template -> Angular template converter shared by the ported slices (S4 products, S7 savings, S8 accounting…).
// Usage: node conv.js <legacy.html> [--root-skip-controller]
const fs = require('fs');

// ---------- expression helpers ----------
let PREFIX = 's';
let FORM_SEQ = 0;
let LOCALS = new Set(); // template-local names (form refs, loop variables, wiz) that must not be prefixed
let LAST_PAGINATE = null; let TODO_HOOK = null; // inside <script type=text/ng-template>: expressions refer to the dialog scope `m`
const KW = new Set(['true','false','null','undefined','this','typeof','in','instanceof','new','$event','$index','$first','$last','$odd','$even','index','m']);
function prefixIdents(expr, p) {
  if (!p) return expr;
  let out = '', q = null, depthBrace = 0;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (q) { out += c; if (c === '\\') { out += expr[++i] || ''; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; out += c; continue; }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i; while (j < expr.length && /[\w$]/.test(expr[j])) j++;
      const id = expr.slice(i, j);
      const before = out.replace(/\s+$/, '');
      const prevCh = before.slice(-1);
      const afterRest = expr.slice(j).replace(/^\s+/, '');
      const isMember = prevCh === '.';
      const isKey = (prevCh === '{' || prevCh === ',') && afterRest[0] === ':' && depthBrace > 0;
      const isPipe = /\|\s*$/.test(before) && !/\|\|\s*$/.test(before);
      if (!isMember && !isKey && !isPipe && !KW.has(id) && !LOCALS.has(id) && !/^ngf_/.test(id) && !/^\d/.test(id)) out += p + '.' + id; else out += id;
      i = j - 1; continue;
    }
    if (c === '{') depthBrace++; if (c === '}') depthBrace--;
    out += c;
  }
  return out;
}
function splitTop(s, sep) {
  // split on single-char sep at depth 0 outside strings; for '|' skip '||'
  const out = []; let depth = 0, q = null, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { cur += c; if (c === '\\') { cur += s[++i] || ''; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    if (c === ')' || c === ']' || c === '}') depth--;
    if (c === sep && depth === 0) {
      if (sep === '|' && (s[i + 1] === '|' || s[i - 1] === '|')) { cur += c; continue; }
      out.push(cur); cur = ''; continue;
    }
    cur += c;
  }
  out.push(cur); return out;
}
function safeNav(expr) {
  if (expr === undefined || expr === null) { TODO_HOOK && TODO_HOOK('valueless attribute'); expr = 'true'; }
  // a.b -> a?.b ; a[b] -> a?.[b]  (outside strings; not numbers; not after ?.)
  let out = '', q = null;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (q) { out += c; if (c === '\\') { out += expr[++i] || ''; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; out += c; continue; }
    const prev = out.replace(/\s+$/, '').slice(-1);
    if (c === '.' && /[\w$)\]]/.test(prev) && /[A-Za-z_$]/.test(expr[i + 1] || '')) {
      // number like 1.5? prev digit and whole token numeric
      const m = out.match(/([\w$]+)$/);
      if (m && /^\d+$/.test(m[1])) { out += c; continue; }
      if (out.endsWith('?')) { out += c; continue; }
      out += '?.'; continue;
    }
    if (c === '[' && /[\w$)\]]/.test(prev) && !/\s$/.test(out)) { out += '?.['; continue; }
    out += c;
  }
  return prefixIdents(out.replace(/\$parent\?\./g, '').replace(/\$parent\./g, ''), PREFIX);
}
function ngFormRefs(expr) {
  // `fromDate{{$index}}.fromDate.$error.required` (ng-form per row) -> the row input's own ngModel ref
  return expr
    .replace(/[\w$]+\{\{\s*\$index\s*\}\}\.(\w+)\.\$error\.(\w+)/g, (m, fld, err) => `ngf_${fld}?.errors?.['${err}']`)
    .replace(/[\w$]+\{\{\s*\$index\s*\}\}\.(\w+)\.\$(invalid|valid|dirty|pristine)/g, (m, fld, pr) => `ngf_${fld}?.${pr}`);
}
function convFilters(expr, read = true) {
  expr = ngFormRefs(expr);
  const parts = splitTop(expr, '|');
  let base = parts[0].trim();
  if (read) base = safeNav(base);
  let res = parts.length > 1 ? '(' + base + ')' : base;
  for (const f of parts.slice(1)) {
    const args = splitTop(f.trim(), ':').map((a) => a.trim());
    const name = args.shift();
    const a = args.map((x) => (read ? safeNav(x) : x));
    if (name === 'translate') res = res + ' | translate' + (a.length ? ':' + a.join(':') : '');
    else res = res + " | ngjs:'" + name + "'" + (a.length ? ':' + a.join(':') : '');
  }
  return parts.length > 1 ? res : res;
}
function convInterp(text) {
  return text.replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => '{{ ' + convFilters(e.trim()) + ' }}');
}
function stmt(expr) {
  // event handler: no safe-nav; $parent removed; filters rare
  return prefixIdents(expr.replace(/\$parent\./g, '').trim(), PREFIX);
}

// ---------- attribute parsing ----------
const ATTR_RE = /([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;
function parseAttrs(s) {
  const out = []; let m;
  while ((m = ATTR_RE.exec(s))) {
    let v = m[2];
    let quote = '"';
    if (v !== undefined) { if (v[0] === '"' || v[0] === "'") { quote = v[0]; v = v.slice(1, -1); } else v = v.replace(/\/$/, ''); }
    out.push({ name: m[1], value: v, quote });
  }
  return out;
}
function q(v) { return v.includes('"') ? "'" + v + "'" : '"' + v + '"'; }
function attrStr(a) { return a.value === undefined ? a.name : a.name + '=' + q(a.value); }

const NG_OPTIONS = /^\s*([\s\S]+?)(?:\s+as\s+([\s\S]+?))?(?:\s+group\s+by\s+([\s\S]+?))?(?:\s+disable\s+when\s+([\s\S]+?))?\s+for\s+(?:([$\w][$\w]*)|(?:\(\s*([$\w][$\w]*)\s*,\s*([$\w][$\w]*)\s*\)))\s+in\s+([\s\S]+?)(?:\s+track\s+by\s+([\s\S]+?))?$/;
function repeatParse(v) {
  // "item in list | filter... track by x" or "(k, v) in obj"
  const m = v.match(/^\s*(?:([$\w]+)|\(\s*([$\w]+)\s*,\s*([$\w]+)\s*\))\s+in\s+([\s\S]+?)(?:\s+track\s+by\s+([\s\S]+?))?\s*$/);
  if (!m) return null;
  return { item: m[1], key: m[2], val: m[3], list: m[4], track: m[5] };
}

// ---------- main ----------
// jQuery (loaded before AngularJS, so angular.element = jQuery) inserts every view through .html(), whose
// htmlPrefilter (jQuery < 3.5) expands "self-closed" non-void tags: `<form-validate …/>` → `<form-validate …></form-validate>`,
// `<select …/>` → `<select …></select>`. Same regex as jQuery 2.2.1 (`rxhtmlTag`), quirks included.
const XHTML_TAG = /<(?!area|br|col|embed|hr|img|input|link|meta|param)(([\w:-]+)[^>]*)\/>/gi;

/**
 * Template fix-ups shared by every slice (applied to the converter output):
 * - legacy markup the browser parser repairs (a second <tbody> closes the first; stray <body>; "</div\n</div>");
 * - AngularJS expression semantics: calling an undefined method is a no-op (`a?.fn?.()`, `s.fn?.()` before the
 *   controller defined it), any value compares with a
 *   boolean literal, `&nbsp;` inside an expression is whitespace;
 * - ng-click ignores the handler's return value, an Angular (click) returning false calls preventDefault() (a checkbox
 *   whose handler returns false would never toggle): ported click handlers never return false.
 */
function postProcess(out) {
  return out
    .replace(/<tbody>(\s*)<\/tbody><\/tbody>/g, '</tbody><tbody>$1</tbody>')
    .replace(/<\/?body>/g, '')
    .replace(/<\/div\s*\n\s*<\/div>/g, '</div>')
    .replace(/&s\.nbsp;/g, ' ')
    .replace(/'([^'\\]*)'\s*==\s*(true|false)/g, "$any('$1')==$2")
    .replace(/\?\.([A-Za-z_$][\w$]*)\(/g, '?.$1?.(')
    .replace(/\b([sm])\.([A-Za-z_$][\w$]*)\(/g, '$1.$2?.(')
    .replace(/\(click\)="([^"]*)"/g, (m, h) => (/;\s*null$/.test(h) ? m : `(click)="${h}; null"`));
}

function convert(html0, isModal) {
  let html = html0.replace(XHTML_TAG, '<$1></$2>');
  const FORMS = new Set(['wiz', '__kv']);
  for (const fm of html.matchAll(/<(?:form|ng-form)\b[^>]*?\sname\s*=\s*["']([^"'{]+)["']/g)) FORMS.add(fm[1]);
  const baseLocals = isModal ? new Set(['m']) : FORMS;
  if (!isModal) FORM_SEQ = 0; // deterministic names for unnamed forms
  const todos = []; TODO_HOOK = (t) => todos.push(t);
  const stack = []; // open tags: {name, out, repeat}
  let formStack = [];
  let out = '';
  let i = 0;
  const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/y;
  const VOID = new Set(['input', 'br', 'hr', 'img', 'meta', 'link', 'col', 'area', 'base', 'source', 'wbr']);
  let pendingAfterOpen = '';
  while (i < html.length) {
    if (html.startsWith('<!--', i)) { const e = html.indexOf('-->', i); out += html.slice(i, e + 3); i = e + 3; continue; }
    if (/^<script\s+type=["']text\/ng-template["']/i.test(html.slice(i, i + 60))) {
      const open = html.indexOf('>', i); const end = html.indexOf('</script>', open);
      const id = (html.slice(i, open).match(/id=["']([^"']+)["']/) || [])[1];
      const prev = PREFIX, prevL = LOCALS; PREFIX = 'm';
      const innerRes = convert(html.slice(open + 1, end), true);
      PREFIX = prev; LOCALS = prevL;
      todos.push(...innerRes.todos);
      out += `<ng-template mifosModalTemplate="${id}" let-m>` + innerRes.out + '</ng-template>';
      i = end + 9; continue;
    }
    if (html[i] === '<') {
      TAG.lastIndex = i;
      const m = TAG.exec(html);
      if (m) {
        const [whole, close, rawName, rawAttrs, selfClose] = m;
        const name = rawName.toLowerCase();
        i += whole.length;
        // a <body>/</body> inside a view (legacy typo for <tbody>) is ignored by the HTML parser: it never opens an
        // element, so rows after it still get the implicit <tbody>
        if (name === 'body') continue;
        if (close) {
          // like the browser: close the nearest open element with this name, implicitly closing the ones inside it;
          // a stray closing tag is ignored
          let k = stack.length - 1;
          while (k >= 0 && stack[k].name !== name) k--;
          if (k < 0) continue;
          while (stack.length > k) {
            const top = stack.pop();
            if (top.form) formStack.pop();
            if (top.drop !== undefined) { out = out.slice(0, top.drop); continue; }
            out += top.closeAs !== undefined ? top.closeAs : '</' + top.raw + '>';
          }
          LOCALS = new Set([...baseLocals, ...stack.flatMap((x) => x.locals || [])]);
          continue;
        }
        // HTML implied end tags: a new <tr> closes an open <tr> (and its cells), a new <td>/<th> closes an open cell,
        // a new <li>/<option> closes the previous one
        const IMPLIED = { tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], li: ['li'], option: ['option'] };
        if (IMPLIED[name]) {
          const boundary = name === 'tr' ? ['table', 'tbody', 'thead', 'tfoot'] : name === 'li' ? ['ul', 'ol'] : name === 'option' ? ['select'] : ['tr'];
          let k = stack.length - 1;
          // a new <tr> closes the open row (with its cells); a new cell closes the open cell
          const targets = name === 'tr' ? ['tr'] : IMPLIED[name];
          while (k >= 0 && !targets.includes(stack[k].name) && !boundary.includes(stack[k].name)) k--;
          if (k >= 0 && targets.includes(stack[k].name)) {
            while (stack.length > k) {
              const top = stack.pop();
              if (top.form) formStack.pop();
              if (top.drop !== undefined) { out = out.slice(0, top.drop); continue; }
              out += top.closeAs !== undefined ? top.closeAs : '</' + top.raw + '>';
            }
          }
        }
        // HTML table fix-ups the browser parser does and Angular's template compiler does not: a <tr> directly in a
        // <table> gets an implicit <tbody>; a <td>/<th> outside a row gets an implicit <tr> (and <tbody>); a new table
        // section closes the open one. Without them Bootstrap 3's `.table > tbody > tr > td` styles do not apply.
        {
          const top = () => stack[stack.length - 1];
          const closeTop = () => { const t = stack.pop(); out += t.closeAs !== undefined ? t.closeAs : '</' + t.raw + '>'; };
          if (['thead', 'tbody', 'tfoot'].includes(name) && top() && ['thead', 'tbody', 'tfoot'].includes(top().name)) closeTop();
          if ((name === 'tr' || name === 'td' || name === 'th') && top() && top().name === 'table') {
            out += '<tbody>'; stack.push({ name: 'tbody', raw: 'tbody', implicit: true });
          }
          if ((name === 'td' || name === 'th') && top() && ['tbody', 'thead', 'tfoot'].includes(top().name)) {
            out += '<tr>'; stack.push({ name: 'tr', raw: 'tr', implicit: true });
          }
        }
        let attrs = parseAttrs(rawAttrs);
        const has = (n) => attrs.find((a) => a.name === n || a.name === 'data-' + n);
        const take = (n) => { const a = has(n); if (a) attrs = attrs.filter((x) => x !== a); return a; };
        let tagName = rawName; let closeAs;
        const extra = []; let structural = null; let ifStructural = null; let inner = '';
        const inRepeat = stack.some((s) => s.repeat);
        const repeatIdx = [...stack].reverse().find((s) => s.repeat);
        const ownLocals = []; let isUibTab = false;
        { const ra = attrs.find((a) => /^(data-)?(ng-repeat|dir-paginate)$/.test(a.name)); if (ra) { const r0 = repeatParse(ra.value); if (r0) ownLocals.push(...[r0.item, r0.key, r0.val].filter(Boolean), '__kv'); } }
        const initIdx = attrs.find((a) => a.name === 'ng-init' && /^\s*[A-Za-z_$][\w$]*\s*=\s*\$index\s*$/.test(a.value || ''));
        if (initIdx) ownLocals.push(initIdx.value.split('=')[0].trim());
        LOCALS = new Set([...baseLocals, ...stack.flatMap((x) => x.locals || []), ...ownLocals]);

        // elements
        if (name === 'form-validate') {
          const f = (has('valattributeform') || {}).value, n = (has('valattribute') || {}).value;
          if (f && FORMS.has(f)) out += `<mifos-form-validate [control]="${f}?.controls?.['${n}'] ?? null" [submitted]="!!(attempted['${f}'] || ${f}?.submitted)" />`;
          else { out += '<mifos-form-validate [control]="null" />'; todos.push('form-validate refers to missing form ' + f); }
          // "<form-validate .../>" is not void in HTML: it swallows the following siblings until the parent closes, and the
          // directive then replaces its content, so those siblings never render
          stack.push({ name, drop: out.length });
          continue;
        }
        if (name === 'api-validate') { out += '<mifos-api-validate />'; stack.push({ name, drop: out.length }); continue; }
        if (name === 'wizard') {
          tagName = 'div'; closeAs = '</div>';
          take('current-step'); const f = take('on-finish');
          extra.push('mifosWizard', '#wiz="mifosWizard"');
          if (f) extra.push(`(finish)="${stmt(f.value)}"`);
        }
        if (name === 'wz-step') {
          tagName = 'div'; closeAs = '</div>';
          const t = take('wz-title'); extra.push('mifosWzStep');
          if (t) extra.push(`wzTitle=${q(convInterp(t.value))}`);
          const d = take('wz-disabled'); if (d) extra.push(`[wzDisabled]="${safeNav(d.value.replace(/^\{\{|\}\}$/g, ''))}"`);
        }
        if (name === 'ng-form') { tagName = 'div'; closeAs = '</div>'; take('name'); }
        let switchOn = null;
        if (attrs.some((a) => /^(data-)?ng-switch$/.test(a.name) && a.value === undefined)) { const o = take('on'); if (o) switchOn = o.value; }
        if (has('uib-alert')) {
          take('uib-alert'); const ty = take('type'); const cl = take('class');
          extra.push(`class="${(cl && cl.value ? cl.value + ' ' : '')}alert alert-${ty && ty.value ? ty.value : 'warning'}"`, 'role="alert"');
          inner = '<button type="button" class="close ng-hide"><span aria-hidden="true">&times;</span><span class="sr-only">Close</span></button><div>';
          closeAs = '</div></' + tagName + '>';
        }
        if (name === 'uib-tabset') { tagName = 'div'; closeAs = '</div>'; extra.push('mifosTabset'); const ac = take('active'); if (ac) extra.push(`[active]="${safeNav(ac.value)}"`); }
        if (name === 'uib-tab') {
          // the tab becomes the tabset's <li> (UI Bootstrap replace: true); its body is rendered in the tab-content pane
          tagName = 'ng-template'; closeAs = '</ng-template>'; extra.push('mifosTab');
          const sel = take('select'); if (sel) extra.push(`(tabSelect)="${stmt(sel.value)}"`);
          isUibTab = true;
        }
        if (name === 'dir-pagination-controls') {
          const P = LAST_PAGINATE || { L: '[]', per: '15' };
          out += `<mifos-pagination [page]="__pg" [totalItems]="(${P.L})?.length || 0" [itemsPerPage]="${P.per}" (pageChange)="__pg = $event" />`;
          stack.push({ name, drop: out.length });
          continue;
        }

        // attributes
        const newAttrs = [];
        let ngModel = null, ngModelAttr = null, ngChange = null, options = null, isForm = name === 'form';
        // ng-show + ng-hide on one element: AngularJS's $animate cancels opposite class changes made in one digest
        const sh = attrs.find((a) => /^(data-)?ng-show$/.test(a.name)), hh = attrs.find((a) => /^(data-)?ng-hide$/.test(a.name));
        if (sh && hh) { attrs = attrs.filter((a) => a !== sh && a !== hh); extra.push(`[mifosShowHide]="[!!(${convFilters(sh.value)}), !!(${convFilters(hh.value)})]"`); }
        for (const a of attrs) {
          let n = a.name.replace(/^data-/, ''); const v = a.value;
          if (/["'<]/.test(n)) { todos.push('malformed attribute dropped ' + n); continue; } // e.g. ng-hide"noData": the browser ignores it
          if (n === 'ng-controller') continue;
          if (n === 'ng-model') { ngModel = v; ngModelAttr = a; continue; }
          if (n === 'ng-change') { ngChange = v; continue; }
          if (n === 'ng-options') { options = v; continue; }
          if (n === 'ng-show') { newAttrs.push(`[class.ng-hide]="!(${convFilters(v)})"`); continue; }
          if (n === 'ng-hide') { newAttrs.push(`[class.ng-hide]="${convFilters(v)}"`); continue; }
          if (n === 'ng-if') { ifStructural = `*ngIf="${convFilters(v)}"`; continue; }
          if (n === 'on-toggle') continue; // uib-dropdown callback; the legacy controllers define no `toggled`
          if (/^(on|bind)-/.test(n)) { todos.push('event-like attribute ' + n); continue; }
          if (n === 'ng-repeat' || n === 'dir-paginate') {
            const r = repeatParse(v);
            if (!r) { todos.push('repeat? ' + v); newAttrs.push(`<!--TODO ng-repeat ${v}-->`); continue; }
            const savedLocals = LOCALS;
            LOCALS = new Set([...baseLocals, ...stack.flatMap((x) => x.locals || [])]);
            let list;
            if (n === 'dir-paginate') {
              const fparts = splitTop(r.list, '|');
              const ipp = fparts.findIndex((x) => /^\s*itemsPerPage\s*:/.test(x));
              const per = ipp >= 0 ? convFilters(fparts[ipp].replace(/^\s*itemsPerPage\s*:/, '').trim()) : '15';
              const rest = fparts.filter((_, k) => k !== ipp).join('|');
              const L = convFilters(rest);
              LAST_PAGINATE = { L, per };
              list = `(${L}) | ngjsPage:__pg:(${per})`; // shared ngjsPage(list, page, perPage)
            } else list = convFilters(r.list);
            LOCALS = savedLocals;
            if (r.key) { list = `(${list}) | ngjsEntries`; todos.push('kv repeat ' + v); }
            const itemVar = r.key ? '__kv' : r.item;
            structural = `*ngFor="let ${itemVar} of ${list}; let $index = index; let $first = first; let $last = last; let $odd = odd; let $even = even"`;
            continue;
          }
          if (n === 'ng-click') { newAttrs.push(`(click)="${stmt(v)}"`); continue; }
          if (n === 'ng-submit') { continue; }
          if (n === 'rc-submit') { continue; }
          if (n === 'ng-keyup') { newAttrs.push(`(keyup)="${stmt(v)}"`); continue; }
          if (n === 'ng-blur') { newAttrs.push(`(blur)="${stmt(v)}"`); continue; }
          if (n === 'ng-disabled') { newAttrs.push(`[disabled]="${convFilters(v)}"`); continue; }
          if (n === 'ng-readonly') { newAttrs.push(`[readonly]="${convFilters(v)}"`); continue; }
          if (n === 'ng-checked') { newAttrs.push(`[checked]="${convFilters(v)}"`); continue; }
          if (n === 'ng-required') { newAttrs.push(`[required]="${convFilters(v)}"`); continue; }
          if (n === 'ng-selected') { newAttrs.push(`[selected]="${convFilters(v)}"`); continue; }
          if (n === 'ng-class') { newAttrs.push(`[ngClass]="${safeNav(v)}"`); continue; }
          if (n === 'ng-style') { newAttrs.push(`[ngStyle]="${safeNav(v)}"`); continue; }
          if (n === 'ng-href') { newAttrs.push(`href=${q(convInterp(v))}`); continue; }
          if (n === 'ng-src') { newAttrs.push(`src=${q(convInterp(v))}`); continue; }
          if (n === 'ng-bind') { inner = `{{ ${convFilters(v)} }}`; continue; }
          if (n === 'ng-switch') { newAttrs.push(`[ngSwitch]="'' + (${safeNav(v === undefined ? switchOn : v)})"`); continue; }
          if (n.toLowerCase() === 'ng-late-validate') continue; // not a directive (late-validate is): AngularJS ignores it
          if (n === 'ng-switch-when') { structural = `*ngSwitchCase="'${v}'"`; continue; }
          if (n === 'ng-switch-default') { structural = '*ngSwitchDefault'; continue; }
          if (n === 'ng-value') { newAttrs.push(`[value]="${safeNav(v)}"`); continue; }
          if (n === 'ng-true-value' || n === 'ng-false-value') { todos.push(n + '=' + v); newAttrs.push(`${n}=${q(v)}`); continue; }
          if (n === 'ng-pattern') { todos.push('ng-pattern ' + v); newAttrs.push(`pattern=${q(v.replace(/^\/|\/$/g, ''))}`); continue; }
          if (n === 'ng-init' && /^\s*[A-Za-z_$][\w$]*\s*=\s*\$index\s*$/.test(v || '') && structural && structural.startsWith('*ngFor')) { structural = structural.replace(/"$/, `; let ${v.split('=')[0].trim()} = index"`); continue; }
          if (n === 'ng-init') { todos.push('ng-init ' + v); continue; }
          if (n === 'ng-autofocus') { newAttrs.push(`[mifosAutofocus]="${safeNav(v)}"`); continue; }
          if (n === 'ng-transclude') continue;
          if (n === 'has-permission') { newAttrs.push(`[mifosHasPermission]="'${v}'"`); continue; }
          if (n === 'uib-tooltip' || n === 'tooltip') { newAttrs.push(`ngbTooltip=${q(convInterp(v))}`); continue; }
          if (n === 'tooltip-append-to-body') { newAttrs.push('container="body"'); continue; }
          if (n === 'tooltip-placement') { newAttrs.push(`placement=${q(v)}`); continue; }
          if (n === 'late-validate') { newAttrs.push('mifosLateValidate'); continue; }
          if (n === 'number') { newAttrs.push(`[number]="${v === undefined ? 'true' : v}"`); continue; }
          if (n === 'decimal-number') { newAttrs.push(`[decimalNumber]="${v === undefined ? 'true' : v}"`); continue; }
          if (n === 'number-format') { newAttrs.push('mifosNumberFormat'); continue; }
          if (n === 'decimals') { newAttrs.push('mifosDecimals'); continue; }
          if (n === 'number-formatng-model') { ngModel = v; ngModelAttr = a; newAttrs.push('mifosNumberFormat'); continue; }
          if (n === 'datepicker-pop') { newAttrs.push('mifosDatePop'); continue; }
          if (n === 'is-open' || n === 'datepicker-options' || n === 'show-weeks') continue;
          if (n === 'min-date' || n === 'mindate') { newAttrs.push(`[minDate]="${safeNav(v)}"`); continue; }
          if (n === 'max-date' || n === 'maxdate') { newAttrs.push(`[maxDate]="${safeNav(v)}"`); continue; }
          // keep the legacy `chosen` attribute too (plain HTML): test tools detect Chosen-enhanced selects by it
          if (n === 'chosen') { newAttrs.push(attrStr(a)); newAttrs.push(v ? `[mifosChosen]="${safeNav(v)}"` : '[mifosChosen]="null"'); continue; }
          if (n === 'wz-previous') { newAttrs.push('(click)="wiz.previous(); $event.preventDefault()"'); continue; }
          if (n === 'wz-next') { newAttrs.push(`(click)="${v ? stmt(v) + '; ' : ''}wiz.next(); $event.preventDefault()"`); continue; }
          if (n === 'boundary-links' || n === 'template-url') continue;
          if (n.startsWith('ng-')) { todos.push('unhandled ' + n + '=' + v); }
          if (name === 'select' && n === 'value') continue; // interpolated value on a select does nothing in AngularJS
          if (v !== undefined && v.includes('{{')) newAttrs.push(`${a.name}=${q(convInterp(v))}`);
          else newAttrs.push(attrStr(a));
        }
        // forms
        if (isForm) {
          const nm = attrs.find((a) => a.name === 'name');
          const fname = nm ? nm.value : 'form' + (++FORM_SEQ);
          newAttrs.push(`#${fname}="ngForm"`);
          const sub = has('ng-submit'), rc = has('rc-submit');
          if (rc) newAttrs.push(`(ngSubmit)="attempted['${fname}'] = true; ${fname}.valid && (${stmt(rc.value)})"`);
          else if (sub) newAttrs.push(`(ngSubmit)="${stmt(sub.value)}"`);
          formStack.push(fname);
        }
        if (ngModel) {
          // keep the legacy attribute (name and value) as a plain HTML attribute: existing ContextQA cases locate
          // fields by it (e.g. select[ng-model='optlang'], input[ng-model='filterText']); it has no behaviour in Angular
          if (ngModelAttr && !/[{}]/.test(ngModelAttr.value || '')) newAttrs.push(attrStr(ngModelAttr));
          if (stack.some((x) => x.name === 'ng-form')) { const nmB = attrs.find((x) => x.name === 'name'); if (nmB && nmB.value) newAttrs.push(`#ngf_${nmB.value}="ngModel"`); }
          const assignable = /^[\w$.\[\]'"()]+$/.test(ngModel.replace(/\s+/g, '')) && !/^[^\[]*\(/.test(ngModel);
          const usedLocals = [...new Set([...ngModel.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)].map((x) => x[1]).filter((x) => LOCALS.has(x) || /^\$(index|first|last|odd|even)$/.test(x)))];
          const localsArg = usedLocals.length ? `, { ${usedLocals.map((x) => x + ': ' + x).join(', ')} }` : '';
          const root = (ngModel.match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1];
          const change = ngChange ? '; ' + stmt(ngChange) : '';
          if (!assignable) newAttrs.push(`[ngModel]="${safeNav(ngModel)}"`);
          else if (PREFIX === 's' && root && !LOCALS.has(root)) {
            // AngularJS ng-model reads undefined parents safely and creates them on write ($parse assign)
            // a select's undefined model must read as null so it matches the empty option (`[ngValue]="null"`)
            const readM = name === 'select' && options ? `(${safeNav(ngModel)}) ?? null` : safeNav(ngModel);
            newAttrs.push(`[ngModel]="${readM}"`, `(ngModelChange)="s.$set('${ngModel.replace(/'/g, "\\'")}', $event${localsArg})${change}"`);
          } else newAttrs.push(`[ngModel]="${safeNav(ngModel)}"`, `(ngModelChange)="${prefixIdents(ngModel, PREFIX)} = $event${change}"`);
          if (!assignable) todos.push('non-assignable ng-model ' + ngModel);
          const nmA = newAttrs.findIndex((x) => /^name=/.test(x));
          if (nmA < 0) newAttrs.push('[ngModelOptions]="{ standalone: true }"');
          // keep the legacy name in the DOM ([attr.name]); the unique per-row [name] is only the form-control key
          else if (inRepeat) { const nv = newAttrs[nmA].replace(/^name=["']|["']$/g, ''); newAttrs[nmA] = `[attr.name]="'${nv}'" [name]="'${nv}_' + $index"`; }
          if (!formStack.length && nmA >= 0) { /* outside form: fine */ }
        } else if (ngChange) todos.push('ng-change without ng-model');
        if (options) {
          const o = options.match(NG_OPTIONS);
          if (!o) { todos.push('ng-options? ' + options); }
          else {
            const select = o[2] ? o[1] : (o[5] || o[7]);
            const label = o[2] ? o[2] : o[1];
            const item = o[5] || ('__kv');
            if (o[6]) todos.push('ng-options kv ' + options);
            if (o[3]) todos.push('ng-options group by ' + options);
            if (o[9]) { todos.push('ng-options track by ' + options); newAttrs.push(`[compareWith]="trackBy('${o[9].replace(new RegExp('^' + item + '\\.'), '')}')"`); }
            else newAttrs.push('[compareWith]="$cmp"');
            newAttrs.push('mifosNgOptions'); // AngularJS "unknown" option (value `?`) when the model matches no option
            const values = convFilters(o[8]);
            const savedL = LOCALS; LOCALS = new Set([...LOCALS, item]);
            pendingAfterOpen = `<option *ngFor="let ${item} of ${values}" [ngValue]="${safeNav(select)}">{{ ${convFilters(label)} }}</option>`;
            LOCALS = savedL;
          }
        }
        if (isUibTab) {
          for (let k = 0; k < newAttrs.length; k++) {
            newAttrs[k] = newAttrs[k].replace(/^\[class\.ng-hide\]=/, '[tabHidden]=').replace(/^\[mifosHasPermission\]=/, '[tabPermission]=').replace(/^class=/, 'tabClass=');
          }
          if (structural) { out += `<ng-container ${structural}>`; closeAs = '</ng-template></ng-container>'; structural = null; }
        }
        if (ifStructural) {
          // ng-repeat (priority 1000) runs before ng-if (600) on the same element: ngIf inside each repeated item
          if (structural) { out += `<ng-container ${structural}>`; closeAs = (closeAs || `</${tagName}>`) + '</ng-container>'; }
          structural = ifStructural;
        }
        const allAttrs = [...extra, ...(structural ? [structural] : []), ...newAttrs];
        const sc = selfClose && !VOID.has(name) ? '' : '';
        out += '<' + tagName + (allAttrs.length ? ' ' + allAttrs.join(' ') : '') + (selfClose && VOID.has(name) ? ' /' : '') + '>';
        if (VOID.has(name)) continue;
        // a "self-closing" non-void element is an open tag in HTML: it stays open until its parent closes
        stack.push({ name, raw: tagName, closeAs, repeat: !!(structural && structural.startsWith('*ngFor')), form: isForm, locals: ownLocals });
        if (inner) out += inner;
        if (pendingAfterOpen) {
          // ngOptions always renders the select's empty option (`<option value="">`) first, wherever it is in the markup
          // the select's own content ends at the first tag that is not an option/optgroup (a "self-closed" select
          // closes when its parent closes, like the browser parses it)
          const tagRe = /<\/?([a-zA-Z][\w-]*)/g; tagRe.lastIndex = i; let endAt = html.length, tm;
          while ((tm = tagRe.exec(html))) { if (!/^(option|optgroup)$/i.test(tm[1])) { endAt = tm.index; break; } }
          const inner = html.slice(i, endAt);
          const emptyOpt = inner.match(/<option\b([^>]*?)\bvalue\s*=\s*["']{2}([^>]*)>([\s\S]*?)<\/option>/);
          if (emptyOpt) {
            const rest = (emptyOpt[1] + ' ' + emptyOpt[2]).trim();
            out += `<option [ngValue]="null"${rest ? ' ' + rest : ''}>${convInterp(emptyOpt[3])}</option>`;
            html = html.slice(0, i + emptyOpt.index) + html.slice(i + emptyOpt.index + emptyOpt[0].length);
          }
          // ngOptions keeps only the empty option: other static <option>s inside the select are removed by AngularJS
          {
            const tagRe2 = /<\/?([a-zA-Z][\w-]*)/g; tagRe2.lastIndex = i; let end2 = html.length, t2;
            while ((t2 = tagRe2.exec(html))) { if (!/^(option|optgroup)$/i.test(t2[1])) { end2 = t2.index; break; } }
            const region = html.slice(i, end2);
            const stripped = region.replace(/<option\b[^>]*>[\s\S]*?<\/option>/gi, (m) => { todos.push('static option dropped (ngOptions): ' + m.replace(/\s+/g, ' ').slice(0, 60)); return ''; });
            html = html.slice(0, i) + stripped + html.slice(end2);
          }
          out += pendingAfterOpen; pendingAfterOpen = '';
        }
        continue;
      }
    }
    // text
    const next = html.indexOf('<', i + 1);
    const text = html.slice(i, next < 0 ? html.length : next);
    out += convInterp(text);
    i = next < 0 ? html.length : next;
  }
  // Angular templates: escape stray @ and { } in text? ({{ }} handled). Escape '@' (control flow) in text.
  out = out.replace(/(^|[^\w])@(?=[a-zA-Z])/g, '$1&#64;');
  const NGP = { valid: 'valid', invalid: 'invalid', dirty: 'dirty', pristine: 'pristine', submitted: 'submitted', touched: 'touched' };
  for (const F of FORMS) {
    if (F === 'wiz' || F === '__kv') continue;
    const esc = F.replace(/[$]/g, '\\$');
    out = out.replace(new RegExp('\\b' + esc + '\\?\\.(\\w+)\\?\\.\\$error\\?\\.(\\w+)', 'g'), (m, fld, err) => `${F}?.controls?.['${fld}']?.errors?.['${err}']`);
    out = out.replace(new RegExp('\\b' + esc + '\\?\\.(\\w+)\\?\\.\\$(valid|invalid|dirty|pristine|touched)', 'g'), (m, fld, pr) => `${F}?.controls?.['${fld}']?.${NGP[pr]}`);
    out = out.replace(new RegExp('\\b' + esc + '\\?\\.\\$(valid|invalid|dirty|pristine|submitted)', 'g'), (m, pr) => `${F}?.${NGP[pr]}`);
  }
  return { out: isModal ? out : postProcess(out), todos };
}

if (require.main === module) {
  const r = convert(fs.readFileSync(process.argv[2], 'utf8'));
  process.stdout.write(r.out);
  if (r.todos.length) process.stderr.write('TODO:\n' + [...new Set(r.todos)].join('\n') + '\n');
}
module.exports = { convert, convFilters, safeNav, postProcess, XHTML_TAG };
