# mifos-ng — Angular 22 side of the Mifos X hybrid

The Mifos X community app is being migrated from AngularJS to Angular 22 slice by slice (spec MIFOS-NG-MIGRATION).
Angular boots first, loads the legacy AngularJS 1.8 app, registers the migrated Angular screens into it and boots it with
`@angular/upgrade` (`UpgradeModule`). Screens that are not migrated yet are still rendered by AngularJS.

## Commands

```bash
npm ci
npx ng build        # production build into dist/mifos-ng/browser (served under /ng/ by the image)
npx ng test --watch=false            # unit tests (Vitest)
npx ng test --watch=false --coverage # with coverage (target ≥ 80 % lines of new code)
npm run test:tools  # node --test for the index.html patch tool
```

## Layout

| Path | What |
|---|---|
| `src/app/legacy-loader.ts` | Loads the legacy RequireJS app (S0a). |
| `src/app/app-module.ts` | Hybrid root module (start-up code only). |
| `src/app/s1-registration.ts` | Downgrades `<mifos-route>` and the shared services into `MifosX_Application` and points the S1 routes at it. |
| `src/app/lazy-route.component.ts` | `<mifos-route [screen]>`: loads a migrated screen and the feature providers on first use. |
| `src/app/features/feature-providers.ts` | HttpClient + API interceptor, ngx-translate, screen services (lazy, own environment injector). |
| `src/app/core/` | Shared services: API config (BR-1), session/auth header (BR-2), permissions (BR-3), translations (BR-5), API errors + interceptor (BR-7, BR-8), local storage with baseline keys (BR-9), legacy bridge. |
| `src/app/shared/` | Shared pipes/directives/components ported from the legacy ones: `dateFormat`, `dotRemove`, `prettifyDataTableColumn`, `[mifosHasPermission]`, `<mifos-form-validate>`, `<mifos-api-validate>`, `select[mifosChosen]`, `input[mifosDatePop]`, `<mifos-pagination>`. |
| `src/app/features/offices/` | Slice S1 screens: Offices list/tree, create, edit, view. |

## How a migrated route works (S1 onward)

The legacy ngRoute router keeps owning the `#/` URL during the hybrid. For each migrated route, `s1-registration.ts`
re-declares the route (`$routeProvider.when(path, {template: '<mifos-route [screen]=…>'})`) after `routes.js`, so the
route renders the downgraded `<mifos-route>` host, which loads the screen component on first use. URLs, query parameters,
back/forward and reload are unchanged. Route parameters are copied to the route scope and passed on (`[route-id]="routeId"`).
To add a screen: add it to `SCREENS` in `lazy-route.component.ts` and a route to the slice's registration list.

**Start-up budget.** Everything a migrated screen needs is loaded lazily, so the login form appears as early as on the
baseline (the S0a regression showed that existing login tests check the form ~2.6 s after navigation). Production builds
use content-hashed file names (`outputHashing: all`); `tools/patch-legacy-index.mjs` writes the hashed `main-*.js` and
`polyfills-*.js` names into `index.html` with no query string, because lazy chunks import `./main-<hash>.js` and any
other URL would load Angular twice. Angular code navigates with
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
2. **Sign-in, home, navigation and the top menu stay in AngularJS for now.** They live in `index.html`/MainController,
   not in route views, and every legacy screen depends on them. The shared Angular services read the same session and
   storage, so both sides stay consistent. They move with S10 (or an S1b follow-up).
3. **Exact locale formatting during the hybrid.** `dateFormat` uses the legacy `dateFilter` when AngularJS is present,
   so dates follow the user's language exactly like the baseline (tmhDynamicLocale); it falls back to Angular `formatDate`.
4. **jQuery Chosen is kept for parent-office selects** (`select[mifosChosen]`), so the searchable combobox and its DOM
   (`#parentId_chosen`) stay identical for users and existing tests. Replaced in S10.
5. **Bundle budget** raised to 450 kB warning / 600 kB error (initial, raw): ng-bootstrap, ngx-translate and forms add
   ~105 kB gzip on top of ~4 MB of legacy scripts (spec §17 allows hybrid slices +15 %).
