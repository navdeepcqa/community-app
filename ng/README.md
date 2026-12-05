# Mifos X community app — Angular 22

The repository root is an Angular 22 CLI workspace (`angular.json`, `package.json`). Since slice S10 the app is a
standard standalone Angular application (`bootstrapApplication`, Angular Router with hash URLs). AngularJS,
`@angular/upgrade`, ngRoute and the legacy `app/scripts/**` sources are gone. The migration history (slices S0–S9,
spec MIFOS-NG-MIGRATION) is kept below for reference.

## Build

```bash
npm ci
npm start              # ng serve: development server on http://localhost:4200 (add ?baseApiUrl=…&tenantIdentifier=…)
npm run build          # ng build --configuration production → dist/mifos-ng/browser
npm test               # Angular unit tests (Vitest)
npm run test:tools     # build-tool tests (node --test ng/tools/*.test.mjs)
./build.sh             # npm ci + build + tool tests + build stamp (what `gradle war` runs)
docker build --build-arg GIT_SHA=$(git rev-parse --short=8 HEAD) -t mifos-community-app .
gradle war             # build/libs/community-app-<version>.war (dist/mifos-ng/browser + WEB-INF/web.xml)
```

CI (`.github/workflows/ci.yml`, Node 22): `npm ci`, `npm run build`, `npm test`, `npm run test:tools`,
`npm audit --omit=dev --audit-level=high`, Docker image build (no push), on pushes and pull requests to `develop`/`master`.

| Output | Source |
|---|---|
| `polyfills.js`, `main-*.js`, lazy `chunk-*.js` | The app (`ng/src/main.ts`, `ng/src/app`) |
| `scripts.js` | Plain global libraries the ported screens still use: underscore, jQuery 2.2.1, Chosen 1.0.0 (`ng/vendor/chosen`), d3 3.3.13 and nvd3 1.1.15-beta (`ng/vendor`) |
| `styles.css` | `app/styles-dev/styles.scss` (npm `bootstrap-sass` 3, `font-awesome`, `chosen-js` CSS) |
| `styles/fontawesome.css`, `styles/legacy-runtime.css` | Font Awesome 3 class names; the CSS AngularJS 1.8.3 and UI Bootstrap 1.3.2 used to inject at run time (`ng-hide`, UIB widgets), still used by the templates |
| `global-translations/`, `images/`, `fonts/`, `angular/i18n/locale_*.json`, `scripts/config/*.json`, `release.json` | Copied from `app/` at the same URLs (all read at run time) |
| `index.html`, `version.json` | `app/index.html`, stamped by `ng/tools/patch-legacy-index.mjs` (build marker, hashed bundle names, `version.json` with `"hybrid": false`) |

S11 removed the legacy AngularJS templates (`app/views`, 357 files, 4.3 MB of build output): no screen requests them
any more (every template is compiled into the bundles). Production output is now ~18.9 MB / 460 files (was 23.3 MB / 816).

## Runtime configuration

`scripts/config/UIconfig.json` is read at start-up (it is a plain static file, so edit it in the deployed container or mount your own).
- `oauthClientSecret`: the OAuth client secret sent by the OAuth sign-in (only used when `SECURITY` is `oauth`; the default build uses basic auth). Default `"123"`, identical to the previous hard-coded value. The file is served to every browser, so this is configuration, not secrecy: use a public OAuth client or proxy the token call if the secret must stay private.

## Security headers

`ng/nginx/default.conf` (shipped in the image) sends CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy and HSTS on every response, from `ng/nginx/security-headers.conf`.

## Layout

| Path | What |
|---|---|
| `src/main.ts`, `src/app/app.config.ts` | `bootstrapApplication(ShellComponent)`; providers (HttpClient + interceptors, ngx-translate, router with `withHashLocation()`); start-up (`startNative`: native legacy services, filters, locale, translations). |
| `src/app/app.routes.ts`, `route-tables.ts`, `legacy-route-paths.ts` | One Angular route per legacy `#/` path (369, from the S1–S9 tables). Path and query parameters reach the screen as `routeParams`, like `$routeParams`; trailing-slash paths match with or without the slash; unknown paths, and the 6 paths whose view never existed on the original app (`DEAD_PATHS`), show the 404 page (`not-found.html`) with a link to `#/home`. |
| `src/app/shell/` | The application shell (top/left navigation, search, notifications, idle logout) ported from `index.html` + MainController/NotificationsController with the legacy-port runtime. |
| `src/app/core/` | API config and interceptors, auth/session, permissions, translations, storage; `legacy-services.ts` + `native-services.ts` provide the AngularJS services the ported controllers call (`$http`, `$q`, `$timeout`, `$translate`, `$idle`, SessionManager, …) without AngularJS; `LegacyBridgeService` serves them by name. |
| `src/app/shared/ng-core-lite.ts`, `ng-app-filters.ts` | Vendored angular.js 1.8.3 pieces (MIT): `$parse`, the built-in filters, `$locale`; the app's own filters. |
| `src/app/features/` | The screens. Ported screens are `LegacyScreen` subclasses (`features/products/legacy-screen.ts`) whose `*.ctrl.ts` are the legacy controllers. |

Libraries that are not on npm go under `ng/vendor/<name>/<version>/` with their licence (`ng/vendor/README.md`).

## Decisions taken in S10 (recommended options, recorded for the owner)

See `factory/MIFOS-NG-MIGRATION/build-s10.md` §2. In short: Bootstrap 3 markup and CSS stay (D3 deferred, no visual
change); jQuery, Chosen, underscore and d3/nvd3 stay as plain global libraries; nvd3 charts are drawn by the vendored
angularjs-nvd3-directives code run natively (`LegacyChartComponent`), so the SVG is unchanged; dialogs close on
navigation; the `window.onunload` logout is removed; routes whose view never existed render an empty page
(S11: they now show the 404 page instead).

---

The sections below describe the hybrid slices (S1–S9) as they were built. Mentions of ngRoute, `UpgradeModule`,
`s*-registration.ts`, `legacy-loader.ts`, `app/scripts/**`, `app/views/**` or the `ng/tools/legacy-port` converter are historical
(those files no longer exist).

# Slice S1: migrated screens

## Layout (S1)

| Path | What |
|---|---|
| `src/app/legacy-loader.ts` | Loads the legacy RequireJS app (S0a). |
| `src/app/app-module.ts` | Hybrid root module (start-up code only). |
| `src/app/s1-registration.ts` | Downgrades `<mifos-route>` and the shared services into `MifosX_Application` and points the S1 routes at it. |
| `src/app/lazy-route.component.ts` | `<mifos-route [screen]>`: loads a migrated screen and the feature providers on first use. |
| `src/app/features/feature-providers.ts` | HttpClient + API interceptor, ngx-translate, screen services (lazy, own environment injector). |
| `src/app/core/` | Shared services: API config (BR-1), session/auth header (BR-2), permissions (BR-3), translations (BR-5), API errors + interceptor (BR-7, BR-8), local storage with baseline keys (BR-9), legacy bridge. |
| `src/app/shared/` | Shared pipes/directives/components ported from the legacy ones: `dateFormat`, `dotRemove`, `prettifyDataTableColumn`, `[mifosHasPermission]`, `<mifos-form-validate>`, `<mifos-api-validate>`, `select[mifosChosen]`, `input[mifosDatePop]`, `<mifos-pagination>`. |
| `src/app/login/` | Sign-in forms rendered at start-up (index.html), legacy translate filter, HTTP loaded on submit. |
| `src/app/features/` | Slice S1 screens: offices, home, rich dashboard, tasks, navigation, profile, help, notifications, `#/login`. |

## How a migrated route works (S1 onward)

The legacy ngRoute router keeps owning the `#/` URL during the hybrid. For each migrated route, `s1-registration.ts`
re-declares the route (`$routeProvider.when(path, {template: '<mifos-route [screen]=…>'})`) after `routes.js`, so the
route renders the downgraded `<mifos-route>` host, which loads the screen component on first use. URLs, query parameters,
back/forward and reload are unchanged. Route parameters are copied to the route scope and passed on (`[route-id]="routeId"`).
To add a screen: add it to `SCREENS` in `lazy-route.component.ts` and a route to the slice's registration list.

**Start-up budget.** Everything a migrated screen needs is loaded lazily (and prefetched when the page is idle), so the
login form appears as early as on the baseline (existing login tests check the form ~2.6 s after navigation). Production
builds use content-hashed file names (`outputHashing: all`); `ng/tools/patch-legacy-index.mjs` writes the hashed
`main-*.js` and `polyfills-*.js` names into `index.html` with no `?v=` (lazy chunks import `./main-<hash>.js`; any other
URL would load Angular twice). `scripts.js` and `styles.css` keep fixed names with `?v=<commit>`. `ng/nginx/default.conf`
serves the hashed files as immutable. Angular code navigates with
`LegacyBridgeService.navigate()` (= `$location.path()`).

Angular API calls use `HttpClient` with `apiInterceptor`, which reproduces the legacy request pipeline: API host and
`Fineract-Platform-TenantId` from `?baseApiUrl=`/`?tenantIdentifier=` (initialTasks.js), the same `Authorization` header as
the legacy `$http` defaults (sign-in itself is still AngularJS), the legacy error state (`errorDetails`/`errorStatus`,
`validationerror` class), maker-checker redirect and loading-indicator events.

## Decisions taken in S1 (recommended options, recorded for the owner)

1. **Bootstrap 5 CSS is not loaded yet.** Decision D3 says ng-bootstrap 21 + Bootstrap 5, but the global Bootstrap 5
   stylesheet would restyle the ~340 legacy Bootstrap 3 screens. Until S10 removes AngularJS, migrated screens keep the
   legacy Bootstrap 3 markup and classes (same look), ng-bootstrap components are used where a widget is needed (the date
   picker), and the few popup rules they need are injected scoped (`ngb-datepicker.mifos-date-pop`). Bootstrap 5 global
   CSS is switched on in S10.
2. **The application shell stays AngularJS until S10.** The top navigation (hover menus BR-6, user menu, language
   switch, global search, notifications bell, idle logout BR-4) lives in `index.html`/MainController and every legacy
   screen depends on its scope (`currentSession`, `optlang`, `searchCriteria`, `logout()`, ...). Moving it now would
   destabilise all ~340 legacy screens, so it moves when they are gone (S10). Sign-in itself is Angular
   (`login/login.components.ts`, `core/auth.service.ts`) and hands the session to the shell through the same
   `$rootScope` events and storage keys as the legacy AuthenticationService.
3. **Exact locale formatting during the hybrid.** `dateFormat` uses the legacy `dateFilter` when AngularJS is present,
   so dates follow the user's language exactly like the baseline (tmhDynamicLocale); it falls back to Angular `formatDate`.
4. **jQuery Chosen is kept for parent-office selects** (`select[mifosChosen]`), so the searchable combobox and its DOM
   (`#parentId_chosen`) stay identical for users and existing tests. Replaced in S10.
5. **`#/expertsearch` stays on the legacy router.** In the baseline it points to `views/expertsearch.html`, which does
   not exist (404), so the previous screen stays on display. There is no screen to migrate; leaving the route
   untouched keeps that behaviour identical. (The activity search lives on the home page and is migrated there.)
6. **nvd3 charts** (rich dashboard) are drawn by the legacy `angularjs-nvd3-directives`, compiled into an isolated
   AngularJS scope by `LegacyChartComponent`, so the SVG is identical; a maintained Angular chart library replaces them
   in S10.
7. **ui-bootstrap look-alikes.** Tabs, collapse, modal and typeahead are small Angular components that emit the exact
   ui-bootstrap 1.3.2 Bootstrap 3 markup (`shared/ui-bootstrap.ts`), and hidden parts use AngularJS's `ng-hide` class,
   so the legacy stylesheet renders them exactly as before. Templates keep whitespace (`preserveWhitespaces`) like
   AngularJS, so inline buttons keep their spacing.
8. **Bundle budget** raised to 450 kB warning / 600 kB error (initial, raw): ng-bootstrap, ngx-translate and forms add
   ~105 kB gzip on top of ~4 MB of legacy scripts (spec §17 allows hybrid slices +15 %).

## Slice S3 (Admin & System, 60 routes) — how the screens were ported

All 60 S3 routes (Appendix A S3-R001..R060) are Angular components in `src/app/features/admin-system/`, registered by
`s3-registration.ts` like S2 (`routeTemplate` with per-route `inputs`: every route parameter, and the query parameters a
screen reads, go to the screen input of the same name). The port is deliberately close to the legacy code so behaviour, markup
and requests stay identical:

- **Templates** were produced by `tools/ngjs-template-convert.mjs` (reusable for S4–S9) from the legacy
  `app/views/**` files, then finished by hand. It keeps the legacy markup (ids, names, classes, labels), and maps
  `ng-repeat`/`dir-paginate`/`ng-options`/`ng-switch`/`ng-show`/`rc-submit`/`has-permission`/`datepicker-pop`/
  `chosen`/filters to Angular equivalents, with undefined-safe reads (AngularJS expressions never throw on
  `undefined`), `ng-hide` class toggling, empty-option select semantics (`?? null` + `ngjsEq`), `href=""` links that do
  not navigate, interpolated `has-permission`, and nested `<form>`s dropped exactly as the browser parser does.
  `tools/ngjs-template-postfix.mjs` applies the shared findings of S7/S8/S9 (click handlers never cancel the click,
  implicit `<tbody>` like the browser parser, one `ng-hide` binding for ng-show + ng-hide). Tests: `npm run test:tools`.
- **Controllers → `LegacyScreen` subclasses** (`legacy-screen.ts`): `resourceFactory.<resource>.<action>(params, body)`
  is a port of AngularJS `$resource` + `$http` (`core/resource-factory.service.ts`) over the legacy resource
  definitions, generated from `app/scripts/services/ResourceFactoryProvider.js` by `tools/gen-legacy-resources.cjs`
  (`core/legacy-resources.ts`, all ~200 resources). Note the legacy call shape: a single object passed to a body action
  (POST/PUT) is the **body** (`roleResource.disableRoles({roleId, command})` sends both in the body and `@` defaults
  put them in the URL) — pass it as `(params?, body)`.
  Calls without an error callback do not raise unhandled errors (the interceptor already shows `<mifos-api-validate>`),
  like `$resource` callbacks. `location.path()`, `searchCriteria/saveSC()`, `mainScope()` (MainController) mirror the
  legacy scope helpers.
- **Change detection:** Angular 22 components are OnPush by default; ported screens use `ChangeDetectionStrategy.Eager`
  (mutable scope-style state) and `preserveWhitespaces`, inside the Eager `<mifos-route>` host.
- **Dialogs** (`$uibModal`): `features/admin-system/legacy-modal.ts` opens the screen's `<ng-template>` in the shared
  Bootstrap-3 dialog (`shared/legacy-modal.ts`); the dialog's own functions are passed as the template context (`let-m`,
  `m.delete()`).
- **Validation messages** set by controllers on their scope (`scope.errorDetails = [...]`) are shown by
  `<mifos-api-validate [details]="errorDetails">`, shadowing API errors exactly like the legacy scope chain.
- Smaller ports: AngularJS `filter`/`orderBy`/`limitTo`/`number`/`date` pipes (`shared/ngjs-pipes.ts`, delegating to the
  legacy `$filter` during the hybrid), `ng-maxlength`/`ng-minlength` (`shared/ngjs-validators.ts`, validation only —
  Angular's `maxlength` would block typing), PaginatorService (`legacy-paginator.ts`), ng-csv export; two-factor tabs on the shared
  `mifos-tabset` (with the legacy `tabPersistence` key), audit user search on the shared `mifosTypeahead`.

Known, intentional differences (no user-visible effect): the legacy maker-checker page renders one extra invisible,
zero-width grouping link (its `for…in` walked `$resource`'s `$promise`/`$resolved` keys); radios get a stable generated
`name` instead of AngularJS's random uid; HTTP errors in the console say "fetch" instead of "XMLHttpRequest".

## Slice S4 (Products): ported controllers on a legacy-scope shim

S4 has 58 routes and ~15,000 lines of AngularJS views (the loan product wizard alone is 2,200), so its screens are
ported mechanically and verified for exact parity instead of being rewritten by hand:

- **Templates** (`features/products/<area>/*.html`) are converted from the legacy views by a deterministic converter
  (directive for directive: `ng-show` → `[class.ng-hide]`, `ng-repeat`/`dir-paginate` → `*ngFor` (+ page slice and
  `<mifos-pagination>`), `ng-options` → `<option *ngFor [ngValue]>` with the empty option first, `ng-model` →
  `[ngModel]` + `$set()` (creates missing parent objects like `$parse.assign`), legacy filters → `| ngjs:'name'`
  (runs the very same AngularJS filter while the hybrid exists), `uib-tooltip` → `ngbTooltip`, `<wizard>`/`<wz-step>` →
  `div[mifosWizard]`/`div[mifosWzStep]`, `<script type="text/ng-template">` dialogs → `<ng-template mifosModalTemplate>`).
  Every member reference reads `s.<name>` (`s` is the component, typed `any`, so templates keep the legacy names).
- **Controllers** (`*.ctrl.ts`) are the legacy controller bodies, unchanged except for minification-safe dialog
  annotations and local declarations of the legacy implicit globals. They run with the component as `$scope`
  (`features/products/legacy-screen.ts`); their AngularJS dependencies are replaced by Angular equivalents with the same
  API: `ResourceFactory` → the shared `core/resource-factory.service.ts` (S3's exact port of `$resource` + `$http` request
  building, on HttpClient; re-exported as `LegacyResourceFactory` from `shared/legacy-resource.ts`), `$location` → the legacy router via `LegacyBridgeService`, `$uibModal` → ng-bootstrap through `shared/legacy-modal.ts`, `WizardHandler` →
  `shared/wizard.component.ts`, `$watch` → re-run on every change-detection pass. Other services (`dateFilter`,
  `$translate`, `$rootScope`) are the legacy ones while AngularJS is still loaded.
- These files carry `// @ts-nocheck`: they are the original JavaScript. S10 (AngularJS removal) types them and replaces
  the remaining legacy services.
- `S4_DEAD_ROUTES` lists appendix A routes whose legacy view file does not exist (`#/loan/:id/viewcollateraldata/…`);
  they keep the legacy definition so they behave exactly as before (the previous page stays on screen).
- **Shared base for S5–S9** (one version of each): `features/products/legacy-screen.ts` (scope shim), `product-imports.ts`
  (`PRODUCT_IMPORTS`), `shared/wizard.component.ts`, `shared/late-validate.directive.ts`, `shared/empty-href.directive.ts`,
  `shared/show-hide.directive.ts`, the `ngjs`/`ngjsPage`/`ngjsEntries` pipes in `shared/ngjs-pipes.ts`, S3's
  `shared/ng-trim.directive.ts`, `shared/legacy-modal.ts` and `chosen.directive.ts`, and the converter in
  `ng/tools/legacy-port/` (see its README for the browser/jQuery/AngularJS behaviours it reproduces).

## Slice S7 (Savings, Deposits, Shares, Transfers)

S7's 49 routes (41 screens, about 9,800 lines of legacy views) use the shared port. Their files are in `features/savings/<area>/`,
generated by `ng/tools/legacy-port/gen-s7.js` from `s7-map.json`, and registered lazily by `s7-registration.ts`.

**UI Bootstrap 1.3.2 ports in `features/savings/legacy-*.ts`.** These are kept separate from the shared S3 versions in
`shared/ui-bootstrap.ts` because the account views depend on markup and behaviour the shared ones don't reproduce:

| Port | What S7 needs that the shared version lacks |
|---|---|
| `div[mifosTabset]` + `ng-template[mifosTab]` (`uib-tabset` / `uib-tab`) | Host is the `<div>` that keeps the legacy classes and attributes (`class="scrollable" tabset-name`), with no extra wrapper. The first tab's `select` callback runs on registration, which the account views use to load their transactions. `[tabHidden]` / `[tabPermission]` hide the tab header. Wheel scrolling of an overflowing strip (`scrollable`). |
| `[uib-dropdown]` / `[uib-dropdown-toggle]` | The "More" action menus (no shared port). |
| `[mifosCollapse]` (`uib-collapse`) | `height: 0px` while collapsed and UIB's class order (`in collapse`) when expanded. |
| `input[mifosTypeahead]` (`uib-typeahead`) | AngularJS `filter:$viewValue` semantics (any nested property, not only the label). `li.uib-typeahead-match > a` markup. Picks a field-joined label. |
| `ngjsResourceUrl` | `ng-src` on report preview iframes bound to an AngularJS `$sce`-trusted URL. |

S4 has no tabs or dropdowns, so S7 screens import only these ports (`SAVINGS_IMPORTS`) and never the shared ones,
which use the same `mifosTab` / `mifosCollapse` / `mifosTypeahead` selectors. Consolidate in S10, when the S3 screens
can move to the UIB-exact versions.
## Slice S9 (Reports, templates, surveys, collection sheets, search, ad-hoc queries, self-service)

S9 uses the S4 approach (converted views, legacy controllers as `*.ctrl.ts` against `LegacyScreen`). All 23 appendix A
routes are migrated (`features/reports/s9-routes.ts`, wired by `s9-registration.ts`). `features/reports/reports-ui.ts`
adds what S4 did not need, each reproducing the legacy DOM/behaviour:

| Legacy | S9 replacement |
|---|---|
| `uib-tabset` / `uib-tab` (UI Bootstrap 1.3.2) | shared `<mifos-tabset>` + `ng-template[mifosTab]` (S3, `shared/ui-bootstrap.ts`) |
| `uib-accordion` / `uib-accordion-group` | `UibAccordionComponent` / `UibAccordionGroupComponent` (`close-others`) |
| `uib-collapse` | shared `[mifosCollapse]` |
| `uib-typeahead="x.value as x.label for x in list \| filter:$viewValue \| limitTo:n"` | shared `input[mifosTypeahead]` (`selectItem` sets the model to `x.value`) |
| `ng-csv` (replace: true) | `div.csv-wrap[mifosCsv]` + hidden link with the same `data:` URI and `download.csv` |
| `scroll` (ScrollbarTopDirective) | `[mifosScrollTop]` (same jQuery wrapper markup) |
| `nvd3-pie-chart` / `nvd3-multi-bar-chart` | shared `<mifos-legacy-chart>` (S1): compiled by the legacy `$compile`, identical chart output, until S10 |
| `ng-show` + `ng-hide` on one element | shared `[mifosShowHide]` (S4 base) |
| `ng-src` of a `$sce` blob URL / `ng-bind-html` of `$sce.trustAsHtml` | `legacyResourceUrl` / `legacyTrustedHtml` pipes |
| `ck-Editor` (CKEditor 4) | **D4:** `<mifos-rich-text>` (ngx-editor 19, MIT). The template controllers import a `CKEDITOR` adapter (`instances.templateeditor.setData/getData/insertText/insertHtml`), so their code is unchanged |

Generated with the shared tools: `FORCE=1 node ng/tools/legacy-port/gen-s9.js && node ng/tools/legacy-port/fixups-s9.js`
(`map-s9.js` → `s9-map.json`). `fixups-s9.js` holds the S9-only conversions: ng-csv, nvd3 charts, the top scrollbar,
uib-collapse, the trusted report iframe and template HTML, the XBRL tabs/typeahead, `ng-true-value` checkboxes,
`input[type=email]` validation, the ngx-editor template editor, `ng-repeat-start/-end` rows in the individual collection
sheet, and the report-dependency `eval("var params=…")` (a direct eval cannot declare variables in an ES module).
