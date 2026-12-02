// Generate S4 screens: ported controller (.ctrl.ts), converted template (.html), component (.component.ts), routes.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { convert } = require('./conv');
const APP = process.env.HOME + '/dev/contextQA/community-app-s8/app';
const OUT = process.env.HOME + '/dev/contextQA/community-app-s8/ng/src/app/features/accounting';
const map = require('./s8-map.json');
const only = process.argv[2] ? process.argv[2].split(',') : null;

// screen key, area, class, view (from map), routes
const AREA = (v) => {
  if (/provisioning\//.test(v)) return 'provisioning';
  const f = path.basename(v);
  if (/glaccount|accounting_coa/.test(f)) return 'gl-accounts';
  if (/acc_rule|accounting_rules/.test(f)) return 'rules';
  if (/closure|close_accounting/.test(f)) return 'closures';
  if (/financial/.test(f)) return 'financial-mappings';
  if (/journalentry|transaction|freqposting|openingbalances|periodic_accrual/.test(f)) return 'journal';
  return 'home';
};
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pascal = (s) => s.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('');

const ctrlFile = {};
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) { const t = fs.readFileSync(p, 'utf8'); for (const c of t.matchAll(/application\.controller\('(\w+)'/g)) ctrlFile[c[1]] = p; } } })(path.join(APP, 'scripts/controllers'));

const screens = {};
for (const o of map) {
  const key = 'a-' + kebab(path.basename(o.view, '.html'));
  (screens[key] ??= { key, view: o.view, ctrl: o.ctrls[0] || null, routes: [] }).routes.push(o);
}
const todosAll = {};
const registry = [];
for (const s of Object.values(screens)) {
  const area = AREA(s.view);
  const dir = path.join(OUT, area);
  fs.mkdirSync(dir, { recursive: true });
  const base = kebab(path.basename(s.view, '.html'));
  const cls = pascal(base) + 'Component';
  registry.push({ key: s.key, area, base, cls, routes: s.routes });
  if (only && !only.includes(s.key)) continue;
  const viewPath = path.join(APP, s.view);
  let html = fs.existsSync(viewPath) ? fs.readFileSync(viewPath, 'utf8') : null;
  let tpl;
  if (html === null) {
    tpl = '';
    todosAll[s.key] = ['legacy view file missing (route renders nothing on the baseline)'];
  } else {
    const r = convert(html);
    tpl = r.out;
    if (r.todos.length) todosAll[s.key] = [...new Set(r.todos)];
  }
  fs.writeFileSync(path.join(dir, base + '.html'), tpl);
  let ctrlImport = '', fnDecl = 'protected readonly controllerFn = (): void => undefined;\n  protected readonly controllerDeps: string[] = [];';
  if (s.ctrl) {
    const cbase = kebab(s.ctrl.replace(/Controller$/, ''));
    const ctsPath = path.join(dir, cbase + '.ctrl.ts');
    if (!fs.existsSync(ctsPath) || process.env.FORCE) cp.execSync(`node ${__dirname}/port.js ${ctrlFile[s.ctrl]} ${ctsPath} ../../products/legacy-screen`);
    ctrlImport = `import { ${s.ctrl}, ${s.ctrl}Deps } from './${cbase}.ctrl';\n`;
    fnDecl = `protected readonly controllerFn = ${s.ctrl};\n  protected readonly controllerDeps = ${s.ctrl}Deps;`;
  }
  const ts = `import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
${ctrlImport}
/**
 * ${s.routes.map((r) => `\`#${r.route}\` (${r.id})`).join(', ')}. Port of \`${s.view}\`${s.ctrl ? ' + ' + s.ctrl : ''}.
 */
@Component({
  selector: 'mifos-${s.key}',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './${base}.html',
})
export class ${cls} extends LegacyScreen {
  ${fnDecl}
}
`;
  fs.writeFileSync(path.join(dir, base + '.component.ts'), ts);
}
// routes table
const dead = registry.filter((r) => !fs.existsSync(path.join(APP, screens[r.key].view)));
const live = registry.filter((r) => !dead.includes(r));
for (const r of dead) { fs.rmSync(path.join(OUT, r.area, r.base + '.html'), { force: true }); fs.rmSync(path.join(OUT, r.area, r.base + '.component.ts'), { force: true }); }
const lines = live.flatMap((r) => r.routes.map((o) => `  { id: '${o.id}', path: '${o.route}', screen: '${r.key}', inputs: { routeParams: '*' } },`));
const deadLines = dead.flatMap((r) => r.routes.map((o) => `  { id: '${o.id}', path: '${o.route}', view: '${screens[r.key].view}' },`));
const screensTs = live.map((r) => `  '${r.key}': () => import('./${r.area}/${r.base}.component').then((m) => m.${r.cls}),`);
fs.writeFileSync(path.join(OUT, 's8-routes.ts'), `import { MigratedRoute, ScreenLoader } from '../organization/s2-routes';

/** Slice S8 (Accounting): screen key → lazy loader (one chunk per screen). Generated from appendix A; see build-s8.md. */
export const S8_SCREENS: Record<string, ScreenLoader> = {
${screensTs.join('\n')}
};

/** S8 routes (appendix A S8-R001..R026) re-pointed at S1's lazy \`<mifos-route>\` host. */
export const S8_ROUTES: MigratedRoute[] = [
${lines.join('\n')}
];

/**
 * Appendix A routes whose legacy view file does not exist (dead links in the original app). On the baseline, opening
 * them fails to load the template and ngRoute keeps the previous page on screen; leaving the legacy route definition
 * in place keeps exactly that behaviour, so there is no screen to migrate. They are removed with AngularJS in S10.
 */
export const S8_DEAD_ROUTES: { id: string; path: string; view: string }[] = [
${deadLines.join('\n')}
];
`);
fs.writeFileSync(require('os').tmpdir() + '/s8-todos.json', JSON.stringify(todosAll, null, 1));
console.log(Object.keys(screens).length, 'screens;', Object.keys(todosAll).length, 'with todos');
