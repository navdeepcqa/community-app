# Mifos X Community App
https://github.com/openMF/mifosx

This is the default web application built on top of the MifosX platform for the mifos user community. It is a
Single-Page App (SPA) written in Angular 22 (TypeScript, standalone components), with Bootstrap 3 styles and Font
Awesome. It talks to the Apache Fineract REST API (`/fineract-provider/api/v1`).

This guide walks through the code for developers and students who want to start working on the community app. For
installing, running, testing and building, see the [README](README.md).

## Codebase

The repository root is an Angular CLI workspace (`angular.json`, `package.json`, `tsconfig*.json`). The application
source is in `ng/src`; static files that are copied into the build unchanged are in `app/`.

### Some important files

`app/index.html`
: The host page. It loads the stylesheets and three bundles built by the Angular CLI, in this order: `polyfills.js`
  (zone.js), `scripts.js` (the plain global libraries some screens still use: underscore, jQuery + Chosen, d3 + nvd3)
  and `main.js` (the application). The page body is just `<mifos-shell>`. `ng/tools/patch-legacy-index.mjs` stamps the
  built copy with the commit and the hashed bundle names.

`ng/src/main.ts`, `ng/src/app/app.config.ts`
: `bootstrapApplication(ShellComponent)` and the application providers: HttpClient with the API interceptor,
  ngx-translate, and the router with `withHashLocation()` (URLs stay `#/...`).

`ng/src/app/app.routes.ts`
: The route table: one route per `#/` path (the S1–S9 route tables of each feature area), each loading its screen
  lazily. Unknown paths, and the few paths the original app declared without a screen, show the 404 page
  (`not-found.html`).

`ng/src/app/shell/`
: The application shell: login page, top and left navigation, global search, notifications and idle logout.

`ng/src/app/core/`
: Cross-cutting services: API host and tenant (`api-config.ts`, from `?baseApiUrl=` / `?tenantIdentifier=`), the
  HTTP interceptor and error handling, authentication and session (`auth.service.ts`, `session.service.ts`, where
  `SECURITY` selects basic auth or OAuth), permissions (`permission.service.ts`), translations (`i18n.ts`) and
  local storage.

`ng/src/app/shared/`
: Reusable pipes, directives and components: date/number formatting, `[mifosHasPermission]`, form and API validation
  messages, pagination, the wizard, tabs/collapse/typeahead, dialogs, Chosen selects.

`ng/src/app/features/<area>/`
: The screens, one folder per functional area (clients, loans, savings, products, accounting, organization,
  admin-system, reports, ...). A screen is a standalone component with its template; API calls go through a typed
  `*.api.ts` service on HttpClient. The reference style is `features/organization/employees/` and `features/offices/`.

`app/styles-dev/`
: The Sass sources of the stylesheet (`styles.scss` imports `main/` and the Bootstrap 3, Font Awesome and Chosen
  styles from npm). The Angular CLI compiles it into `styles.css`; do not edit generated CSS.

## Application structure

    community-app
    ├── angular.json, package.json, tsconfig*.json   Angular CLI workspace
    ├── ng
    │   ├── src            application source (main.ts, app/)
    │   ├── public         files copied to the build root (favicon)
    │   ├── vendor         libraries that are not on npm (Chosen 1.0, d3, nvd3), with licences
    │   ├── nginx          nginx site used by the Docker image
    │   └── tools          build tools (host page stamping) and their tests
    ├── app
    │   ├── index.html     host page
    │   ├── WEB-INF        web.xml for the WAR
    │   ├── angular/i18n   date/number locale definitions (locale_<code>.json)
    │   ├── fonts          font files
    │   ├── global-translations  UI labels per language (locale-<code>.json)
    │   ├── images         images
    │   ├── scripts/config UIconfig.json, LogoConfig.json (runtime configuration)
    │   ├── styles         Font Awesome 3 classes and the ng-hide / widget CSS
    │   └── styles-dev     Sass sources
    ├── Dockerfile, build.sh, build.gradle, release.sh
    └── .github/workflows/ci.yml

## Localisation

The app supports multiple languages through labels. In templates a label is translated with the `translate` pipe,
for example:

    {{ 'label.heading.frequentpostings' | translate }}

`app/global-translations/locale-en.json` holds the English text:

    "label.heading.frequentpostings": "Frequent Postings",

When you add a new label, add it to `locale-en.json` only and leave the other locale files to the translators.

## Working on issues and enhancements

Start by running the app (`npm start`) against a Fineract backend and clicking through the screens. To find the code
behind something you see, inspect the element in the browser developer tools and search the repository for a unique
id, label key or route (`#/...`): routes lead to `app.routes.ts` and the feature's route table, label keys to the
templates that use them. Add or update the unit test (`*.spec.ts` next to the code) for your change and run
`npm test` before opening a pull request.
