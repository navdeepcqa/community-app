#!/usr/bin/env node
// Post-fixes for ported templates (shared findings of S7/S8/S9, applied to every S3 template and by the converter):
//  1. ng-click ignores the handler's return value; an Angular (click) handler returning false calls preventDefault(),
//     so ported click handlers end with `; null`.
//  2. The browser HTML parser wraps <tr> rows that sit directly in a <table> in an implicit <tbody> (Bootstrap styles
//     `.table > tbody > tr > td`); Angular templates do not, so the <tbody> is made explicit.
//  3. An element with both ng-show and ng-hide becomes one `[class.ng-hide]` binding (two bindings to the same class
//     would let the last one win).
// Usage: node ngjs-template-postfix.mjs <file.html>...
import { readFileSync, writeFileSync } from 'node:fs';

export function neverCancelClicks(html) {
  return html.replace(/\(click\)="([^"]*)"/g, (m, h) => (/;\s*null\s*$/.test(h) ? m : `(click)="${h.replace(/;\s*$/, '')}; null"`));
}

export function mergeNgHide(html) {
  return html.replace(/<[a-zA-Z][^<>]*>/g, (tag) => {
    const parts = [...tag.matchAll(/\s\[class\.ng-hide\]="([^"]*)"/g)];
    if (parts.length < 2) return tag;
    const merged = parts.map((p) => `(${p[1]})`).join(' || ');
    let first = true;
    return tag.replace(/\s\[class\.ng-hide\]="([^"]*)"/g, () => {
      if (first) {
        first = false;
        return ` [class.ng-hide]="${merged}"`;
      }
      return '';
    });
  });
}

/** Wraps <tr> runs that are direct children of a <table> (outside thead/tbody/tfoot) in <tbody>. */
export function implicitTbody(html) {
  let out = '';
  let i = 0;
  // stack of tables: { section: current open section tag or null, auto: whether we opened a tbody }
  const stack = [];
  const re = /<(\/?)(table|thead|tbody|tfoot|tr)\b[^>]*>|<!--[\s\S]*?-->/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    const close = m[1] === '/';
    const tag = m[2].toLowerCase();
    const top = stack[stack.length - 1];
    let insertBefore = '';
    if (!close && tag === 'table') {
      stack.push({ section: null, auto: false });
    } else if (close && tag === 'table') {
      if (top && top.auto) insertBefore = '</tbody>';
      stack.pop();
    } else if (top && !close && (tag === 'thead' || tag === 'tbody' || tag === 'tfoot')) {
      if (top.auto) {
        insertBefore = '</tbody>';
        top.auto = false;
      }
      top.section = tag;
    } else if (top && close && (tag === 'thead' || tag === 'tbody' || tag === 'tfoot')) {
      top.section = null;
    } else if (top && !close && tag === 'tr' && !top.section && !top.auto) {
      insertBefore = '<tbody>';
      top.auto = true;
    }
    if (insertBefore) {
      out += html.slice(i, m.index) + insertBefore;
      i = m.index;
    }
  }
  return out + html.slice(i);
}

/**
 * AngularJS ngOptions without an empty option renders an "unknown" option (`value="?"`, selected) while the model
 * matches nothing; S2's LEGACY_SELECT renders it with `legacyUnknown`. Applies to converted ng-options selects
 * (`[compareWith]="ngjsEq"`) that have no `[ngValue]="null"` placeholder.
 */
export function unknownOption(html) {
  return html.replace(/<select([^>]*?)\[ngModel\]="\(([^"]+?)\) \?\? null"([^>]*?\[compareWith\]="ngjsEq"[^>]*)>([\s\S]*?)<\/select>/g, (m, pre, model, post, body) => {
    if (/\[ngValue\]="null"/.test(body) || /<option[^>]*\svalue=""/.test(body) || /legacyUnknown/.test(body)) return m;
    return `<select${pre}[ngModel]="(${model}) ?? null"${post}><option *ngIf="(${model}) == null" [ngValue]="null" legacyUnknown></option>${body}</select>`;
  });
}

export function postfix(html) {
  return unknownOption(implicitTbody(mergeNgHide(neverCancelClicks(html))));
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  for (const f of process.argv.slice(2)) {
    const before = readFileSync(f, 'utf8');
    const after = postfix(before);
    if (after !== before) {
      writeFileSync(f, after);
      console.log('fixed', f);
    }
  }
}
