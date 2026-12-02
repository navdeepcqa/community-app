// S9 fix-ups applied after gen-s9.js (run them together: `FORCE=1 node gen-s9.js && node fixups-s9.js`): the legacy
// constructs the shared converter leaves as TODOs for S9. Not idempotent: always regenerate first.
const fs = require('fs');
const path = require('path');
const { convert } = require('./conv');
const ROOT = path.resolve(__dirname, '../..');
const APP = path.resolve(ROOT, '../app');
const R = path.join(ROOT, 'src/app/features/reports');

function edit(rel, fn) {
  const p = path.join(R, rel);
  const before = fs.readFileSync(p, 'utf8');
  const after = fn(before);
  if (after !== before) {
    fs.writeFileSync(p, after);
    console.log('fixed', rel);
  }
}
function must(s, old) {
  if (!s.includes(old)) throw new Error('fix-up anchor not found: ' + old.slice(0, 80));
}

// ng-csv (replace: true): the button becomes `div.csv-wrap > div.element + a.hidden-link` with its attributes merged.
function csv(s) {
  return s.replace(/<button type="button" class="btn btn-primary" ng-csv="csvData">([\s\S]*?)<\/button>/g,
    '<div type="button" class="btn btn-primary csv-wrap" [mifosCsv]="s.csvData"><div class="element">$1</div><a class="hidden-link ng-hide"></a></div>');
}

edit('reports/run-reports.html', (s) => {
  s = csv(s);
  // nvd3 charts: compiled by the legacy angularjs-nvd3-directives (shared S1 component), identical SVG output
  s = s.replace(/<nvd3-pie-chart ([^>]*)>\s*<svg height="1300"><\/svg>\s*<\/nvd3-pie-chart>/, (m, attrs) =>
    `<mifos-legacy-chart markup='<nvd3-pie-chart ${attrs}><svg height="1300"></svg></nvd3-pie-chart>' [scopeValues]="{ chartData: s.chartData, xFunction: s.xFunction, yFunction: s.yFunction }" />`);
  s = s.replace(/<nvd3-multi-bar-chart ([^>]*)>\s*<svg><\/svg>\s*<\/nvd3-multi-bar-chart>/, (m, attrs) =>
    `<mifos-legacy-chart markup='<nvd3-multi-bar-chart ${attrs}><svg></svg></nvd3-multi-bar-chart>' [scopeValues]="{ barData: s.barData }" />`);
  s = s.replace('<div scroll>', '<div mifosScrollTop>');
  s = s.replace('<div uib-collapse="hidePentahoReport" class="row alert-block span tab-content">', '<div [mifosCollapse]="!!s.hidePentahoReport" class="row alert-block span tab-content">');
  s = s.replace('src="{{ s.baseURL }}"', '[attr.src]="s.baseURL | legacyResourceUrl"');
  // RunReportsController sets its own scope.errorDetails (client-side "field is required" messages)
  s = s.replace('<mifos-api-validate />', '<mifos-api-validate [details]="s.errorDetails" />');
  return s;
});

edit('search/advsearch.html', (s) => {
  s = csv(s);
  // ng-true-value: the model holds the legacy string (false when unchecked)
  // (the shared converter keeps the legacy ng-model attribute before [ngModel]; keep it here too)
  s = s.replace(/type="checkbox" ng-true-value="'(\w+)'"( (?:data-)?ng-model="[^"]*")? \[ngModel\]="s\.formData\?\.(\w+)" \(ngModelChange\)="s\.\$set\?\.\('formData\.\w+', \$event\)"/g,
    (m, v, nm, k) => `type="checkbox"${nm || ''} [ngModel]="s.formData?.${k} === '${v}'" (ngModelChange)="s.$set?.('formData.${k}', $event ? '${v}' : false)"`);
  return s;
});

edit('reports/xbrl.html', (s) => {
  // shared ui-bootstrap tabset (S3): <mifos-tabset> + <ng-template [mifosTab]="heading">
  // the tabset's closing </div> is the first one after its last </ng-template>
  if (s.includes('<div mifosTabset tabset-name="xbrlTabset">')) {
    const a = s.indexOf('<div mifosTabset tabset-name="xbrlTabset">');
    const last = s.lastIndexOf('</ng-template>');
    const close = s.indexOf('</div>', last);
    s = s.slice(0, a) + '<mifos-tabset>' + s.slice(a + '<div mifosTabset tabset-name="xbrlTabset">'.length, close) + '</mifos-tabset>' + s.slice(close + '</div>'.length);
  }
  s = s.replace(/<ng-template mifosTab heading="\{\{ \(('[^']+')\) \| translate \}\}">/g, '<ng-template [mifosTab]="($1) | translate">');
  // shared typeahead: suggestions by label, the model gets the GL account value (`glaccount.value as glaccount.label`)
  s = s.replace(/uib-typeahead="glaccount\.value as glaccount\.label for glaccount in glaccounts \| filter:\$viewValue \| limitTo:8"/g,
    '[mifosTypeahead]="s.glaccounts" [itemLabel]="glLabel" (selectItem)="mixtaxonomy.mapping = $any($event)?.value"');
  return s;
});

edit('reports/xbrl.component.ts', (s) => (s.includes('glLabel') ? s : s.replace(/(export class XbrlComponent extends LegacyScreen \{\n)/,
  "$1  /** `glaccount.label` (the typeahead suggestion text). */\n  readonly glLabel = (g: { label?: string } | null) => g?.label ?? '';\n")));
edit('selfservice/createuser.html', (s) => s.replace(/<input type="email" (?!email )/g, '<input type="email" email '));
edit('templates/viewtemplate.html', (s) => s.replace('<td ng-bind-html="templateText"></td>', '<td [innerHTML]="s.templateText | legacyTrustedHtml"></td>'));
for (const f of ['templates/createtemplate.html', 'templates/edittemplate.html']) {
  edit(f, (s) => s.replace(/<textarea id="templateeditor" ck-Editor ((?:(?:data-)?ng-model="[^"]*" )?\[ngModel\]="s\.formData\?\.text" \(ngModelChange\)="[^"]*" \[ngModelOptions\]="\{ standalone: true \}")><\/textarea>/,
    '<mifos-rich-text editorId="templateeditor" $1></mifos-rich-text>'));
}
for (const f of ['templates/create-template.ctrl.ts', 'templates/edit-template.ctrl.ts']) {
  edit(f, (s) => (s.includes("from '../reports-ui'") ? s : s.replace(/^(import \{ annotate \} from '[^']+';)$/m,
    "$1\n// D4: the template editor is ngx-editor; this stands in for the CKEditor 4 global the controller used.\nimport { CKEDITOR } from '../reports-ui';")));
}
edit('reports/run-reports.ctrl.ts', (s) => s.replace(
  `eval("var params={};params." + paramData.inputName + "='" + parentParamValue + "';");`,
  `// was: eval("var params={};params." + name + "='" + value + "';") — a direct eval cannot declare \`params\` in an
                                // ES module (strict mode), so the same object is built directly.
                                var params = {};
                                params[paramData.inputName] = String(parentParamValue);`));

// plain <select ng-model> (no ngOptions): AngularJS unknown option `? hashKey ?` (shared SelectUnknownDirective, as S8)
function tagPlainSelects() {
  for (const dir of fs.readdirSync(R)) {
    const d = path.join(R, dir);
    if (!fs.statSync(d).isDirectory()) continue;
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.html'))) {
      edit(path.join(dir, f), (s) => s.replace(/<select\b(?![^>]*mifosNgOptions)(?![^>]*mifosSelectUnknown)([^>]*\[ngModel\][^>]*)>/g, '<select mifosSelectUnknown$1>'));
    }
  }
}

// individualcollectionsheet: ng-repeat-start/-end pairs become one repeated <ng-container>; $parent.$index = client index
{
  let h = fs.readFileSync(path.join(APP, 'views/collection/individualcollectionsheet.html'), 'utf8');
  h = h.replace(/<tr ng-repeat-start="([^"]+)">/g, '<ng-repeat-group ng-repeat="$1"><tr>');
  h = h.replace(/(<tr[^>]*?)\s+ng-repeat-end>([\s\S]*?<\/tr>)(\s*<\/tbody>)/g, (m, open, rest, close) => `${open}>${rest}</ng-repeat-group>${close}`);
  h = h.replace(/\$parent\.\$index/g, '__clientIndex');
  let t = convert(h).out;
  t = t.replace(/<ng-repeat-group /g, '<ng-container ').replace(/<\/ng-repeat-group>/g, '</ng-container>');
  t = t.replace(/(<tbody \*ngFor="let client of [^"]*?)let \$index = index;/g, '$1let __clientIndex = index;');
  t = t.replace(/s\.__clientIndex/g, '__clientIndex');
  fs.writeFileSync(path.join(R, 'collection/individualcollectionsheet.html'), t);
  console.log('fixed collection/individualcollectionsheet.html (repeat groups)');
}

// after every template is final (incl. the regenerated collection sheet)
tagPlainSelects();
