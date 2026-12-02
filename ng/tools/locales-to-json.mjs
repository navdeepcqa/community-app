// S10: convert app/angular/i18n/angular-locale_<code>.js (AngularJS ngLocale modules loaded by tmhDynamicLocale)
// into plain JSON data (app/angular/i18n/locale_<code>.json) that the Angular app loads without AngularJS or eval.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const dir = process.argv[2] ?? 'app/angular/i18n';
for (const file of readdirSync(dir).filter((f) => /^angular-locale_.+\.js$/.test(f))) {
  let locale = null;
  const angular = { module: (_n, _d, spec) => spec[1]({ value: (name, v) => { if (name === '$locale') locale = v; } }) };
  vm.runInNewContext(readFileSync(join(dir, file), 'utf8'), { angular });
  const { pluralCat, ...data } = locale;
  const out = join(dir, file.replace('angular-locale_', 'locale_').replace(/\.js$/, '.json'));
  writeFileSync(out, JSON.stringify(data, null, 1) + '\n');
  console.log('wrote', out);
}
