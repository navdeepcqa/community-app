# Angular 22 hybrid shell for the Mifos X community app

The repository root is an Angular 22 CLI workspace (`angular.json`, `package.json`). It serves the existing
AngularJS 1.8.3 back-office app (`app/`) inside an Angular shell (`ng/src`) through `@angular/upgrade`'s
`UpgradeModule`. Screens are migrated to Angular slice by slice (spec MIFOS-NG-MIGRATION §10).

## Build (slice S0b: Angular CLI only)

```bash
npm ci
npm run build          # ng build --configuration production → dist/mifos-ng/browser
npm test               # Angular unit tests (Vitest)
npm run test:tools     # build-tool tests (node --test ng/tools/*.test.mjs)
docker build --build-arg GIT_SHA=$(git rev-parse --short=8 HEAD) -t mifos-community-app .
```

There is no Bower, Grunt, RequireJS, Compass or Ruby step. One build target produces the whole site:

| Output | Source |
|---|---|
| `polyfills.js`, `main.js` | Angular shell (`ng/src/main.ts`, `ng/src/app`) |
| `scripts.js` | Legacy libraries and `app/scripts/**` as ordered global scripts. The list lives in `ng/tools/legacy-scripts.mjs`; run `node ng/tools/legacy-scripts.mjs --write` after adding or removing a legacy source |
| `styles.css` | `app/styles-dev/styles.scss`, compiled by the CLI with npm `bootstrap-sass`, `font-awesome` and `chosen-js` |
| `views/`, `global-translations/`, `images/`, `fonts/`, `angular/`, `scripts/config/`, `styles/fontawesome.css`, `release.json` | Copied from `app/` at the same URLs |
| `bower_components/ckeditor/`, `bower_components/angular-utils-pagination/dirPagination.tpl.html` | CKEditor 4 (npm `ckeditor4`) and the pagination template, at their old URLs |
| `index.html`, `version.json` | `app/index.html`, stamped by `ng/tools/patch-legacy-index.mjs` (build marker, `?v=<sha>`, `version.json` with `"build": "angular-cli"`) |

The host page loads `polyfills.js` (zone.js), then `scripts.js`, then `main.js`. All three are deferred and run in
document order, so AngularJS is evaluated after zone.js. The shell checks that `window.angular` and `window.mifosX`
are present, hands AngularJS to `setAngularJSGlobal` and calls `UpgradeModule.bootstrap(document.documentElement,
['MifosX_Application'])`.

## Explicit dependency injection

The CLI renames local identifiers when it bundles global scripts, so AngularJS cannot read injection names from
function parameters. The legacy sources therefore carry explicit annotations (`['$log', function ($log) {…}]`,
`Name.$inject = […]`):

- in S0b they were added once with `ng-annotate-patched -a`;
- `ng/tools/annotate-legacy-di.mjs --write` adds them for controllers passed by reference (the `$uibModal`
  dialogs), which ng-annotate does not follow.

`npm run test:tools` fails if a function the injector calls is left without annotations. New or changed legacy code
must keep explicit annotations.

## Libraries

Versions are unchanged from the Bower build. Most come from npm. The libraries listed in `ng/vendor/README.md` are
vendored with their licences.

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
