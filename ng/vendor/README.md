# Vendored libraries

S11 B2 removed every plain global library from the build (the `scripts.js` bundle is gone):

| Library | Was | Replaced by |
|---|---|---|
| jQuery | 2.2.1 (npm) | native DOM / Angular |
| Chosen (jQuery) | 1.0.0, vendored here | `ng/src/app/shared/chosen-select.ts`, a TypeScript port with the same markup (MIT notice in the file); stylesheet vendored from chosen-js 1.8.7 in `app/styles-dev/main/_chosen-vendor.scss` |
| d3 + nvd3 | 3.3.13 + 1.1.15-beta, vendored here | Chart.js 4 (npm) in `ng/src/app/features/dashboard/chart.component.ts` |
| angularjs-nvd3-directives | 0.0.8, vendored as `features/dashboard/nvd3-directives.ts` | same |
| underscore | 1.13.8 (npm) | native JS |
| bootstrap-sass | 3.3.7 (npm) | `bootstrap` 5 (npm, Sass) |
| font-awesome | 4.1.0 (npm) | `font-awesome` 4.7.0 (npm, same `fa fa-*` classes) |

Still vendored as TypeScript inside `ng/src` (verbatim, under its licence): angular.js 1.8.3 `$parse`, filters and
locale data (MIT, `shared/ng-core-lite.ts`).
