// Port a legacy AngularJS controller file to a TS module exporting the controller body + its DI names.
// Usage: node port.js <ControllerFile.js> <out.ts> <relpath-to-legacy-screen>
const fs = require('fs');
const [, , file, outFile, rel] = process.argv;
const src = fs.readFileSync(file, 'utf8');

function matchBrace(s, openIdx) {
  let depth = 0, q = null, i = openIdx, inLine = false, inBlock = false, inRe = false;
  for (; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (inLine) { if (c === '\n') inLine = false; continue; }
    if (inBlock) { if (c === '*' && n === '/') { inBlock = false; i++; } continue; }
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && n === '/') { inLine = true; continue; }
    if (c === '/' && n === '*') { inBlock = true; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') depth++;
    if (c === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

const out = ["// @ts-nocheck", "/* eslint-disable */",
  `// Ported from ${file.replace(/^.*\/app\//, 'app/')}: the legacy controller body, unchanged except that`,
  "// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`",
  "// (see legacy-screen.ts).",
  `import { annotate } from '${rel}';`, ''];
const re = /(\w+Cont(?:r)?oller)\s*:\s*function\s*\(([^)]*)\)\s*\{/g;
let m;
while ((m = re.exec(src))) {
  const name = m[1];
  const open = m.index + m[0].length - 1;
  const close = matchBrace(src, open);
  let body = src.slice(open + 1, close);
  // deps from registration
  const reg = src.match(new RegExp("controller\\('" + name + "'\\s*,\\s*\\[([^\\]]*)"));
  const deps = reg ? reg[1].split(',').map((x) => x.trim()).filter((x) => /^['"]/.test(x)).map((x) => x.slice(1, -1)) : [];
  // annotate dialog controllers: controller: X  ->  controller: annotate(X, [params of X])
  body = body.replace(/controller\s*:\s*([A-Za-z_$][\w$]*)/g, (mm, id) => {
    const d = body.match(new RegExp('(?:var|let|const)\\s+' + id + '\\s*=\\s*function\\s*\\(([^)]*)\\)')) || body.match(new RegExp('function\\s+' + id + '\\s*\\(([^)]*)\\)'));
    if (!d) return mm;
    const names = d[1].split(',').map((x) => x.trim()).filter(Boolean).map((x) => `'${x}'`);
    return `controller: annotate(${id}, [${names.join(', ')}])`;
  });
  // sloppy-mode implicit globals (`copyChartData = function…` without var) throw in an ES module: declare them locally
  const declared = new Set();
  for (const d of body.matchAll(/\b(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/g)) declared.add(d[1]);
  for (const d of (m[2] + ',' + [...body.matchAll(/function\s*\w*\s*\(([^)]*)\)/g)].map((x) => x[1]).join(',')).split(',')) if (d.trim()) declared.add(d.trim());
  const implicit = new Set();
  for (const a of body.matchAll(/(^|[;{}\n]\s*)([A-Za-z_$][\w$]*)\s*=(?!=)/g)) if (!declared.has(a[2])) implicit.add(a[2]);
  if (implicit.size) body = `\n            var ${[...implicit].join(', ')}; // legacy implicit globals${body}`;
  out.push(`export const ${name}Deps = ${JSON.stringify(deps)};`);
  out.push(`export function ${name}(${m[2]}) {${body}}`, '');
}
fs.writeFileSync(outFile, out.join('\n'));
console.log('ported', outFile);
