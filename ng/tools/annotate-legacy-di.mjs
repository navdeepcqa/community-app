#!/usr/bin/env node
// Explicit AngularJS dependency-injection annotations for the legacy sources (slice S0b).
//
// The Angular CLI renames local identifiers when it bundles global scripts, so AngularJS can no longer read
// injection names from function parameters. In S0b the legacy sources were annotated once, without reformatting:
//   1. ng-annotate-patched `-a` on app/scripts (run/config blocks, directives, filters, services, providers,
//      `$inject` for functions referenced by name);
//   2. this tool with `--write`: controllers passed by reference (`controller: SomeCtrl`, the $uibModal dialogs),
//      parameterised inline `controller:` / `resolve:` functions, and functions registered by member reference
//      (`$httpProvider.interceptors.push(mifosX.services.X)`), which ng-annotate does not follow.
// `--check` (used by the tool tests) fails when a function would still need an annotation.
// Usage: node ng/tools/annotate-legacy-di.mjs [--write|--check] <files...>
import { readFileSync, writeFileSync } from 'node:fs';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
const files = process.argv.slice(2).filter((f) => !f.startsWith('--'));
const write = process.argv.includes('--write');
let total = 0; const report = [];
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true }); } catch (e) { report.push(`PARSE ${file}: ${e.message}`); continue; }
  const refs = new Set(); const inline = [];
  // Already annotated: `['a', 'b', function (a, b) {}]` elements and `Name.$inject = [...]` assignments.
  const wrapped = new Set(); const injected = new Set();
  walk.full(ast, (node) => {
    if (node.type === 'ArrayExpression' && node.elements.length > 1) {
      const last = node.elements[node.elements.length - 1];
      if (last && last.type === 'FunctionExpression' && node.elements.slice(0, -1).every((e) => e && e.type === 'Literal' && typeof e.value === 'string')) wrapped.add(last);
    }
    if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && node.left.property.name === '$inject' && node.left.object.type === 'Identifier') injected.add(node.left.object.name);
  });
  walk.full(ast, (node) => {
    if (node.type !== 'Property' || node.key?.name !== 'controller' && node.key?.value !== 'controller') return;
    if (node.value.type === 'Identifier' && !injected.has(node.value.name)) refs.add(node.value.name);
    if ((node.value.type === 'FunctionExpression' || node.value.type === 'ArrowFunctionExpression') && node.value.params.length && !wrapped.has(node.value)) inline.push(node.value);
  });
  walk.full(ast, (node) => {
    if (node.type !== 'Property' || node.key?.name !== 'resolve' || node.value.type !== 'ObjectExpression') return;
    for (const p of node.value.properties) if (p.value.type === 'FunctionExpression' && p.value.params.length && !wrapped.has(p.value)) inline.push(p.value);
  });
  const edits = [];
  walk.full(ast, (node) => {
    if (node.type === 'VariableDeclaration') {
      for (const d of node.declarations) {
        if (d.id.type === 'Identifier' && refs.has(d.id.name) && d.init && d.init.type === 'FunctionExpression' && d.init.params.length) {
          const names = d.init.params.map((p) => p.name);
          const lineStart = src.lastIndexOf('\n', node.start) + 1;
          const indent = src.slice(lineStart, node.start).match(/^\s*/)[0];
          edits.push({ at: node.end, text: `\n${indent}${d.id.name}.$inject = ${JSON.stringify(names).replace(/","/g, "', '").replace(/^\["/, "['").replace(/"\]$/, "']")};` });
          refs.delete(d.id.name);
        }
      }
    }
    if (node.type === 'FunctionDeclaration' && refs.has(node.id.name) && node.params.length) {
      const lineStart = src.lastIndexOf('\n', node.start) + 1;
      const indent = src.slice(lineStart, node.start).match(/^\s*/)[0];
      const names = node.params.map((p) => p.name);
      edits.push({ at: node.end, text: `\n${indent}${node.id.name}.$inject = ${JSON.stringify(names).replace(/","/g, "', '").replace(/^\["/, "['").replace(/"\]$/, "']")};` });
      refs.delete(node.id.name);
    }
  });
  // Functions registered by member reference, e.g. `$provide.factory('X', mifosX.services.X)` or
  // `$httpProvider.interceptors.push(mifosX.services.X)`: annotate `mifosX.services.X.$inject` before that statement.
  const DI_CALLS = new Set(['provider', 'factory', 'service', 'controller', 'directive', 'filter', 'decorator', 'config', 'run', 'component', 'animation']);
  const defs = new Map();
  walk.full(ast, (node) => {
    if (node.type === 'Property' && node.key && (node.key.name || node.key.value) && node.value.type === 'FunctionExpression' && node.value.params.length) defs.set(node.key.name || node.key.value, node.value);
  });
  const memberDone = new Set();
  walk.ancestor(ast, {
    CallExpression(node, ancestors) {
      if (node.callee.type !== 'MemberExpression') return;
      const name = node.callee.property.name;
      const isPush = name === 'push' && src.slice(node.callee.object.start, node.callee.object.end).endsWith('interceptors');
      if (!DI_CALLS.has(name) && !isPush) return;
      const arg = node.arguments[node.arguments.length - 1];
      if (!arg || arg.type !== 'MemberExpression' || arg.property.type !== 'Identifier') return;
      const path = src.slice(arg.start, arg.end);
      const fn = defs.get(arg.property.name);
      if (!fn || wrapped.has(fn) || memberDone.has(path) || src.includes(`${path}.$inject`)) return;
      const stmt = [...ancestors].reverse().find((a) => a.type === 'ExpressionStatement');
      if (!stmt) return;
      const lineStart = src.lastIndexOf('\n', stmt.start) + 1;
      const indent = src.slice(lineStart, stmt.start).match(/^\s*/)[0];
      edits.push({ at: stmt.start, text: `${path}.$inject = [${fn.params.map((p) => `'${p.name}'`).join(', ')}];\n${indent}` });
      memberDone.add(path);
    },
  });
  for (const fn of inline) {
    const names = fn.params.map((p) => p.name);
    edits.push({ at: fn.start, text: `[${names.map((n) => `'${n}'`).join(', ')}, ` });
    edits.push({ at: fn.end, text: ']' });
  }
  for (const r of refs) report.push(`UNRESOLVED ${file}: controller ${r}`);
  if (!edits.length) continue;
  total += edits.filter((e) => !e.text.startsWith(']')).length;
  report.push(`${file}: ${edits.filter((e) => e.text !== ']').length}`);
  let out = src;
  for (const e of edits.sort((a, b) => b.at - a.at)) out = out.slice(0, e.at) + e.text + out.slice(e.at);
  acorn.parse(out, { ecmaVersion: 'latest', sourceType: 'script' });
  if (write) writeFileSync(file, out);
}
console.log(report.join('\n')); console.log('annotations:', total);
if (process.argv.includes('--check') && total > 0) process.exit(1);
