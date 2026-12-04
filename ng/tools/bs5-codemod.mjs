#!/usr/bin/env node
/**
 * Bootstrap 3 -> Bootstrap 5 class codemod for the Angular templates (S11 phase B2).
 *
 * Usage:
 *   node ng/tools/bs5-codemod.mjs [--check] [--report] [--exclude <dir>]... [path ...]
 *
 * Paths default to ng/src/app. `.html` files are transformed whole; in `.ts` files only the inline templates
 * (`template: \`...\``) are. `--check` writes nothing and exits 1 when a file would change (CI guard / dry run).
 * `--report` prints what the codemod cannot fix safely (it is re-run on loans/accounting after their rewrite lands).
 *
 * The transform only touches class lists: `class="..."` tokens (interpolated tokens are left as they are),
 * `[class.x]` binding names and quoted keys of `[ngClass]` object literals. Ids, names, ng-model attributes, option
 * values and texts are never changed (DOM test contract). Context rules use the element stack: `.form-horizontal`
 * descendants, children of breadcrumb/pagination/nav/dropdown lists, `select` vs `input`.
 *
 * The idempotent output can be re-run safely: every target class is a Bootstrap 5 class that has no rule here.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

/** Token -> replacement tokens, applied everywhere (no context needed). */
export const SIMPLE_MAP = {
  'pull-right': ['float-end'],
  'pull-left': ['float-start'],
  'text-right': ['text-end'],
  'text-left': ['text-start'],
  'center-block': ['d-block', 'mx-auto'],
  'img-responsive': ['img-fluid'],
  'img-rounded': ['rounded'],
  'img-circle': ['rounded-circle'],
  thumbnail: ['img-thumbnail'],
  'table-condensed': ['table-sm'],
  'sr-only': ['visually-hidden'],
  'sr-only-focusable': ['visually-hidden-focusable'],
  hide: ['d-none'],
  hidden: ['d-none'],
  'hidden-xs': ['d-none', 'd-sm-block'],
  'hidden-sm': ['d-sm-none', 'd-md-block'],
  'hidden-md': ['d-md-none', 'd-lg-block'],
  'hidden-lg': ['d-lg-none'],
  'visible-xs': ['d-block', 'd-sm-none'],
  'visible-sm': ['d-none', 'd-sm-block', 'd-md-none'],
  'visible-md': ['d-none', 'd-md-block', 'd-lg-none'],
  'visible-lg': ['d-none', 'd-lg-block'],
  'btn-default': ['btn-outline-secondary'],
  'btn-xs': ['btn-sm', 'btn-xs'],
  'btn-block': ['d-block', 'w-100'],
  'help-block': ['form-text'],
  'form-control-static': ['form-control-plaintext'],
  checkbox: ['form-check'],
  radio: ['form-check'],
  'checkbox-inline': ['form-check', 'form-check-inline'],
  'radio-inline': ['form-check', 'form-check-inline'],
  'navbar-right': ['ms-auto'],
  'navbar-left': ['me-auto'],
  'navbar-fixed-top': ['fixed-top'],
  'navbar-fixed-bottom': ['fixed-bottom'],
  'navbar-toggle': ['navbar-toggler'],
  'navbar-default': ['navbar-light'],
  'dropdown-menu-right': ['dropdown-menu-end'],
  'dropdown-menu-left': ['dropdown-menu-start'],
  'input-group-addon': ['input-group-text'],
  'input-group-btn': ['d-flex'],
  'btn-group-xs': ['btn-group-sm'],
  'alert-dismissable': ['alert-dismissible'],
  panel: ['card', 'border'],
  'panel-default': [],
  'panel-primary': ['border-primary'],
  'panel-success': ['border-success'],
  'panel-info': ['border-info'],
  'panel-warning': ['border-warning'],
  'panel-danger': ['border-danger'],
  'panel-heading': ['card-header'],
  'panel-body': ['card-body'],
  'panel-footer': ['card-footer'],
  'panel-title': ['card-title'],
  'panel-group': ['accordion'],
  'well-sm': ['p-2'],
  'well-lg': ['p-4'],
  'list-group-item-heading': ['mt-0', 'mb-1'],
  'list-group-item-text': ['mb-0'],
  'progress-bar-success': ['bg-success'],
  'progress-bar-info': ['bg-info'],
  'progress-bar-warning': ['bg-warning'],
  'progress-bar-danger': ['bg-danger'],
  'progress-striped': [],
  'form-horizontal': [],
  'navbar-form': ['d-flex'],
  close: ['btn-close'],
  'media-body': ['flex-grow-1'],
  'media-left': ['flex-shrink-0', 'me-3'],
  'media-right': ['flex-shrink-0', 'ms-3'],
  'media-object': ['d-block'],
  'media-heading': ['mt-0', 'mb-1'],
  media: ['d-flex'],
};

const LABEL_VARIANTS = { default: 'secondary', primary: 'primary', success: 'success', info: 'info', warning: 'warning', danger: 'danger' };
const TRANSPARENT_TAGS = new Set(['ng-container', 'ng-template', 'ng-content']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Tokens that only make sense with Bootstrap 3 (left behind = something to fix by hand). */
export const BS3_ONLY = new Set([
  ...Object.keys(SIMPLE_MAP), 'control-label', 'form-group', 'form-inline', 'well', 'in', 'input-sm', 'input-lg',
  'col-xs-1', 'input-group-btn', 'caret', 'pager', 'label-default', 'label-primary', 'label-success', 'label-info',
  'label-warning', 'label-danger', 'navbar-header', 'btn-group-xs', 'divider', 'open',
]);

/**
 * Transform one element's class token list. `ctx` = { tag, attrs (lower-case name -> value), parent, ancestors,
 * inHorizontal, type }. Returns the new token list (order kept, duplicates removed).
 */
export function mapClasses(tokens, ctx = {}) {
  const tag = (ctx.tag || '').toLowerCase();
  const parentClasses = ctx.parent?.origClasses ?? new Set();
  const grandClasses = ctx.grandParent?.origClasses ?? new Set();
  const has = new Set([...tokens, ...(ctx.origClasses ?? [])]);
  const out = [];
  const push = (...t) => t.forEach((x) => out.push(x));
  for (const t of tokens) {
    if (t.includes('{{')) { push(t); continue; }
    let m;
    if ((m = /^col-xs-(\d+)$/.exec(t))) { push(`col-${m[1]}`); continue; }
    if ((m = /^col-xs-offset-(\d+)$/.exec(t))) { push(`offset-${m[1]}`); continue; }
    if ((m = /^col-(sm|md|lg)-offset-(\d+)$/.exec(t))) { push(`offset-${m[1]}-${m[2]}`); continue; }
    if ((m = /^col-(xs|sm|md|lg)-(push|pull)-(\d+)$/.exec(t))) { continue; } // no BS5 equivalent; reported
    if ((m = /^label-(default|primary|success|info|warning|danger)$/.exec(t)) && has.has('label')) {
      push(`bg-${LABEL_VARIANTS[m[1]]}`);
      continue;
    }
    if (t === 'label' && [...has].some((x) => /^label-(default|primary|success|info|warning|danger)$/.test(x))) { push('badge'); continue; }
    if (t === 'badge' && ![...has].some((x) => x.startsWith('bg-') || x.startsWith('text-bg-'))) { push('badge', 'bg-secondary', 'rounded-pill'); continue; }
    if (t === 'form-control' && tag === 'select') { push('form-select'); continue; }
    if (t === 'input-sm' || t === 'input-lg') {
      const size = t.slice(-2);
      push(tag === 'select' ? `form-select-${size}` : `form-control-${size}`);
      if (!has.has('form-control') && tag !== 'select') push('form-control');
      continue;
    }
    if (t === 'form-group') {
      if (ctx.inHorizontal) push('row', 'mb-3');
      else push('mb-3');
      continue;
    }
    if (t === 'control-label') {
      if (ctx.inHorizontal) push('col-form-label', 'text-sm-end');
      else push('form-label');
      continue;
    }
    if (t === 'well') {
      if (has.has('card') || has.has('panel')) push('card-body', 'mb-4');
      else push('card', 'card-body', 'bg-light', 'mb-4');
      continue;
    }
    if (t === 'in' && ['collapse', 'fade', 'modal', 'tab-pane', 'tooltip', 'popover', 'modal-backdrop'].some((c) => has.has(c))) { push('show'); continue; }
    if (t === 'pull-right' && has.has('dropdown-menu')) { push('dropdown-menu-end'); continue; }
    if (t === 'pull-left' && has.has('dropdown-menu')) { push('dropdown-menu-start'); continue; }
    if (t === 'divider' && parentClasses.has('dropdown-menu')) { push('dropdown-divider'); continue; }
    if (t === 'btn-xs' && has.has('btn-sm')) { push(t); continue; } // already migrated (btn-sm + btn-xs size)
    if (Object.prototype.hasOwnProperty.call(SIMPLE_MAP, t)) { push(...SIMPLE_MAP[t]); continue; }
    push(t);
  }
  // Bootstrap 5 styles linked list-group items (hover, colour) only with .list-group-item-action.
  if ((tag === 'a' || tag === 'button') && has.has('list-group-item') && !has.has('list-group-item-action')) out.push('list-group-item-action');
  // Context additions (children of Bootstrap list components); not for class bindings.
  if (ctx.dynamic) return [...new Set(out)];
  if (tag === 'li' && (parentClasses.has('breadcrumb'))) out.push('breadcrumb-item');
  if (tag === 'li' && (parentClasses.has('pagination'))) out.push('page-item');
  if ((tag === 'a' || tag === 'span') && ctx.parent?.tag === 'li' && grandClasses.has('pagination')) out.push('page-link');
  if (tag === 'li' && (parentClasses.has('nav') || parentClasses.has('nav-tabs') || parentClasses.has('nav-pills') || parentClasses.has('navbar-nav'))) out.push('nav-item');
  if (tag === 'a' && ctx.parent?.tag === 'li' && (grandClasses.has('nav') || grandClasses.has('nav-tabs') || grandClasses.has('nav-pills') || grandClasses.has('navbar-nav')) && !has.has('dropdown-item')) out.push('nav-link');
  if (tag === 'a' && ctx.parent?.tag === 'li' && grandClasses.has('dropdown-menu') && !has.has('nav-link')) out.push('dropdown-item');
  if (tag === 'li' && parentClasses.has('dropdown-menu') && (has.has('dropdown-header'))) { /* BS5 keeps .dropdown-header */ }
  if (tag === 'input' && (ctx.parent?.origClasses?.has('checkbox') || ctx.parent?.origClasses?.has('radio'))) { /* native look kept */ }
  return [...new Set(out)];
}

// ---------------------------------------------------------------------------------------------------------------
// Markup scanning

const TAG_RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const ATTR_RE = /(\s+)([^\s"'>\/=]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;

function splitClassValue(value) {
  // Whitespace-separated tokens; a token that contains an interpolation is kept as one opaque token.
  const tokens = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    if (value.startsWith('{{', i)) { depth++; cur += '{{'; i++; continue; }
    if (value.startsWith('}}', i) && depth) { depth--; cur += '}}'; i++; continue; }
    const ch = value[i];
    if (!depth && /\s/.test(ch)) { if (cur) tokens.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur) tokens.push(cur);
  return tokens;
}

function parseAttrs(attrStr) {
  const attrs = [];
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(attrStr))) {
    attrs.push({ ws: m[1], name: m[2], eq: m[3] ?? '', raw: m[4] ?? null });
  }
  return attrs;
}

function unquote(raw) {
  if (raw == null) return { q: '', v: '' };
  if (raw[0] === '"' || raw[0] === "'") return { q: raw[0], v: raw.slice(1, -1) };
  return { q: '', v: raw };
}

/** Transform quoted object keys of an `[ngClass]` expression: `{'a b': cond}`. Returns [newExpr, changed]. */
function transformNgClassExpr(expr, ctx, warnings, where) {
  let changed = false;
  const out = expr.replace(/(['"])([\w\s-]+)\1(\s*:)/g, (all, q, body, colon) => {
    const toks = body.trim().split(/\s+/);
    const mapped = mapClasses(toks, { ...ctx, parent: ctx.parent, dynamic: true });
    if (mapped.join(' ') !== toks.join(' ')) { changed = true; return `${q}${mapped.join(' ')}${q}${colon}`; }
    return all;
  });
  // Any other BS3-only class inside string literals (ternaries, arrays) is reported, not rewritten.
  for (const m of out.matchAll(/(['"])([\w\s-]+)\1(?!\s*:)/g)) {
    for (const tok of m[2].trim().split(/\s+/)) if (BS3_ONLY.has(tok) && tok !== 'open' && tok !== 'in') warnings.push(`${where}: dynamic class '${tok}' in ${expr.slice(0, 80)}`);
  }
  return [out, changed];
}

const TABLE_TAGS = new Set(['td', 'th', 'tr', 'thead', 'tbody', 'tfoot', 'table', 'col', 'colgroup', 'caption']);
const INLINE_TAGS = new Set(['a', 'abbr', 'b', 'br', 'button', 'code', 'em', 'i', 'img', 'input', 'label', 'select', 'small', 'span', 'strong', 'textarea', 'sup', 'sub', 'u']);
const isGridCol = (c) => /^col(-(sm|md|lg|xl|xxl))?(-(\d+|auto))?$/.test(c);
const hasGridCol = (set) => [...set].some(isGridCol);

/**
 * Transform an Angular/HTML template string. Returns { code, warnings }.
 *
 * Two passes: (1) parse the start tags into a tree and map every element's classes; (2) apply the grid rules that
 * need the whole tree, then rewrite only the tags whose class list changed.
 *
 * Grid rules (Bootstrap 3 floats vs Bootstrap 5 flex):
 *  - a parent of grid columns that is not a `.row` (BS3 floated the columns anyway) becomes `row mx-0`, which keeps
 *    the columns side by side with their 15px padding and no negative margin, exactly like the BS3 floats;
 *  - a non-column child of a `.row` gets `px-0` (block elements: full width, no gutter, as in BS3) or
 *    `col-auto px-0` (inline elements and component hosts: content width, side by side, as in BS3), plus `ms-auto`
 *    when it floated right;
 *  - table cells keep their col-* classes (both versions only set the width there).
 */
export function transformTemplate(src, where = 'template', lineOffset = 0) {
  const warnings = [];
  const elements = [];
  const stack = [];
  TAG_RE.lastIndex = 0;
  let m;
  const lineAt = (idx) => lineOffset + src.slice(0, idx).split('\n').length;
  while ((m = TAG_RE.exec(src))) {
    const [full, closing, rawTag, attrStr, selfClose] = m;
    if (full.startsWith('<!--')) continue;
    const tag = rawTag.toLowerCase();
    if (closing) {
      const idx = stack.map((e) => e.tag).lastIndexOf(tag);
      if (idx >= 0) stack.length = idx;
      continue;
    }
    const attrs = parseAttrs(attrStr);
    const visible = stack.filter((e) => !TRANSPARENT_TAGS.has(e.tag));
    const parent = visible[visible.length - 1];
    const grandParent = visible[visible.length - 2];
    const inHorizontal = stack.some((e) => e.origClasses.has('form-horizontal'));
    const classAttr = attrs.find((a) => a.name.toLowerCase() === 'class' && a.raw != null);
    const origTokens = classAttr ? splitClassValue(unquote(classAttr.raw).v) : [];
    const origClasses = new Set(origTokens);
    for (const a of attrs) { const b = /^\[class\.([\w-]+)\]$/.exec(a.name); if (b) origClasses.add(b[1]); }
    const el = {
      tag, rawTag, attrs, attrStr, full, index: m.index, line: lineAt(m.index), parent, classAttr, origTokens,
      origClasses, inHorizontal, children: [], changed: false,
    };
    el.tokens = mapClasses(origTokens, { tag, parent, grandParent, inHorizontal, origClasses });
    el.finalClasses = new Set(el.tokens);
    if (parent) parent.children.push(el);
    elements.push(el);
    if (!selfClose && !VOID_TAGS.has(tag)) stack.push(el);
  }

  const addTokens = (el, ...toks) => {
    for (const t of toks) if (!el.finalClasses.has(t)) { el.tokens.push(t); el.finalClasses.add(t); }
  };
  // Grid rule 1: parents of orphan columns become flex rows without negative margins.
  for (const el of elements) {
    if (TABLE_TAGS.has(el.tag) || !hasGridCol(el.finalClasses)) continue;
    const p = el.parent;
    if (!p || p.finalClasses.has('row') || TABLE_TAGS.has(p.tag)) continue;
    if (p.finalClasses.has('form-check')) continue;
    addTokens(p, 'row', 'mx-0');
  }
  // Grid rule 2: non-column children of rows.
  for (const el of elements) {
    const p = el.parent;
    if (!p || !p.finalClasses.has('row') || TRANSPARENT_TAGS.has(el.tag) || TABLE_TAGS.has(el.tag) && el.tag !== 'table') continue;
    if (el.tag === 'br') { warnings.push(`${where}:${el.line}: <br> inside a flex .row has no effect`); continue; }
    if (['script', 'style', 'hr', 'template'].includes(el.tag)) continue;
    if (hasGridCol(el.finalClasses) || [...el.finalClasses].some((c) => /^(offset-|d-none$|clearfix$|w-100$)/.test(c))) continue;
    const inline = INLINE_TAGS.has(el.tag) || el.tag.includes('-');
    // `.btn` keeps its own padding (it wins over `.row > *`); other inline elements must not get the gutter.
    if (inline && el.finalClasses.has('btn')) addTokens(el, 'col-auto');
    else if (inline) addTokens(el, 'col-auto', 'px-0');
    else addTokens(el, 'px-0');
    if (el.finalClasses.has('float-end')) addTokens(el, 'ms-auto');
  }

  // Notes for a human.
  for (const el of elements) {
    for (const t of el.origTokens) {
      if (/^col-\w+-(push|pull)-\d+$/.test(t)) warnings.push(`${where}:${el.line}: '${t}' dropped (no BS5 push/pull)`);
      if (t === 'input-group-btn') warnings.push(`${where}:${el.line}: input-group-btn wrapper (unwrap for BS5)`);
      if (t === 'caret') warnings.push(`${where}:${el.line}: caret span`);
      if (t === 'pager') warnings.push(`${where}:${el.line}: pager`);
      if (t === 'close') warnings.push(`${where}:${el.line}: close -> btn-close (remove the × text)`);
      if (t.includes('{{') && /(col-xs|pull-|btn-default|panel|well|label-)/.test(t)) warnings.push(`${where}:${el.line}: interpolated class '${t}'`);
    }
  }

  // Pass 2: rewrite tags.
  let result = '';
  let last = 0;
  for (const el of elements) {
    let changed = false;
    const ctx = { tag: el.tag, parent: el.parent, grandParent: el.parent?.parent, inHorizontal: el.inHorizontal, origClasses: el.origClasses };
    if (el.tokens.join(' ') !== el.origTokens.join(' ')) {
      if (el.classAttr && !el.tokens.length) {
        el.attrs.splice(el.attrs.indexOf(el.classAttr), 1);
      } else if (el.classAttr) {
        const { q } = unquote(el.classAttr.raw);
        el.classAttr.raw = `${q || '"'}${el.tokens.join(' ')}${q || '"'}`;
      } else {
        el.attrs.push({ ws: ' ', name: 'class', eq: '=', raw: `"${el.tokens.join(' ')}"` });
      }
      changed = true;
    }
    for (const a of el.attrs) {
      const lname = a.name.toLowerCase();
      const b = /^\[class\.([\w-]+)\]$/.exec(a.name);
      if (b) {
        const mapped = mapClasses([b[1]], { ...ctx, dynamic: true });
        if (mapped.length === 1 && mapped[0] !== b[1]) { a.name = `[class.${mapped[0]}]`; changed = true; }
        else if (mapped.length === 0) warnings.push(`${where}:${el.line}: [class.${b[1]}] has no Bootstrap 5 equivalent`);
        else if (mapped.length > 1) {
          a.name = `[class.${mapped[0]}]`;
          a.extra = mapped.slice(1).map((t) => ({ ws: ' ', name: `[class.${t}]`, eq: a.eq, raw: a.raw }));
          changed = true;
        }
      } else if (['[ngclass]', 'ng-class', 'data-ng-class', '[class]'].includes(lname) && a.raw != null) {
        const { q, v } = unquote(a.raw);
        const [nv, ch] = transformNgClassExpr(v, ctx, warnings, `${where}:${el.line}`);
        if (ch) { a.raw = `${q}${nv}${q}`; changed = true; }
      }
    }
    // Bootstrap 5 styles the active tab on the link: copy the tab <li>'s active state to its new .nav-link.
    if (el.tag === 'a' && el.finalClasses.has('nav-link') && el.parent?.tag === 'li') {
      const p = el.parent;
      const binding = p.attrs.find((a) => a.name === '[class.active]');
      if (binding && !el.attrs.some((a) => a.name === '[class.active]')) {
        el.attrs.push({ ws: ' ', name: '[class.active]', eq: '=', raw: binding.raw });
        changed = true;
      } else if (p.origTokens.includes('active') && p.classAttr && !el.finalClasses.has('active') && el.classAttr) {
        el.tokens.push('active');
        el.classAttr.raw = `"${el.tokens.join(' ')}"`;
        changed = true;
      }
    }
    if (!changed) continue;
    const tail = el.full.slice(1 + el.rawTag.length + el.attrStr.length);
    const attrsOut = el.attrs
      .map((a) => `${a.ws}${a.name}${a.raw != null ? a.eq + a.raw : ''}${(a.extra || []).map((e) => `${e.ws}${e.name}${e.eq}${e.raw}`).join('')}`)
      .join('');
    result += src.slice(last, el.index) + `<${el.rawTag}${attrsOut}${tail}`;
    last = el.index + el.full.length;
  }
  result += src.slice(last);
  return { code: result, warnings };
}

/** Transform the inline templates (`template: \`...\``) of a TypeScript source. */
export function transformTs(src, where = 'file.ts') {
  const warnings = [];
  const code = src.replace(/(template\s*:\s*)(`[\s\S]*?`|'(?:[^'\\\n]|\\.)*')/g, (all, open, literal, offset) => {
    const q = literal[0];
    const body = literal.slice(1, -1);
    const close = q;
    const line = src.slice(0, offset).split('\n').length - 1;
    const r = transformTemplate(body, where, line);
    warnings.push(...r.warnings);
    return open + q + r.code + close;
  });
  return { code, warnings };
}

export function transformFile(path, src) {
  const ext = extname(path);
  if (ext === '.html') return transformTemplate(src, path);
  if (ext === '.ts' && !path.endsWith('.spec.ts')) return transformTs(src, path);
  return { code: src, warnings: [] };
}

function walk(dir, excludes, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (excludes.some((e) => p === e || p.startsWith(e + '/'))) continue;
    const st = statSync(p);
    if (st.isDirectory()) walk(p, excludes, out);
    else if (/\.(html|ts)$/.test(name)) out.push(p);
  }
  return out;
}

function main(argv) {
  const args = argv.slice(2);
  const check = args.includes('--check');
  const report = args.includes('--report');
  const excludes = [];
  const paths = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--exclude') excludes.push(args[++i].replace(/\/$/, ''));
    else if (!args[i].startsWith('--')) paths.push(args[i].replace(/\/$/, ''));
  }
  if (!paths.length) paths.push('ng/src/app');
  const files = paths.flatMap((p) => (statSync(p).isDirectory() ? walk(p, excludes) : [p]));
  let changedFiles = 0;
  const allWarnings = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const { code, warnings } = transformFile(relative(process.cwd(), f), src);
    allWarnings.push(...warnings);
    if (code !== src) {
      changedFiles++;
      if (!check) writeFileSync(f, code);
    }
  }
  if (report) for (const w of allWarnings) console.log(w);
  console.error(`bs5-codemod: ${changedFiles} file(s) ${check ? 'would change' : 'changed'} of ${files.length}; ${allWarnings.length} note(s)`);
  if (check && changedFiles) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv);
