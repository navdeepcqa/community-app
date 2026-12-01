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
