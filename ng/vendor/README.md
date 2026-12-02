# Vendored libraries

Since S10 (AngularJS removed) only plain global libraries remain in `scripts.js`. These are vendored because npm does not
publish them at the version the app has always served. Each file sits next to its licence.

| Library | Version | File | Licence | Why vendored |
|---|---|---|---|---|
| d3 | 3.3.13 | `d3/3.3.13/d3.min.js` | BSD-3-Clause (`LICENSE`, from the npm tarball) | The npm package installs an old jsdom whose native `contextify` build fails on current Node |
| nvd3 | 1.1.15-beta | `nvd3/1.1.15-beta/nv.d3.min.js` | Apache-2.0 (`LICENSE.md`) | Not on npm at this version |
| Chosen (jQuery) | 1.0.0 | `chosen/1.0.0/chosen.jquery.min.js` | MIT (notice in the file header) | The app's own copy (was `app/scripts/modules/`); npm `chosen-js` 1.8.7 is used only for its CSS |

Also vendored as TypeScript inside `ng/src` (verbatim, under their licences): angular.js 1.8.3 `$parse`, filters and
locale data (MIT, `shared/ng-core-lite.ts`), and angularjs-nvd3-directives 0.0.8 (Apache-2.0,
`features/dashboard/nvd3-directives.ts`).

Removed in S10, no longer needed: ng-idle 0.3.5 (native `$idle` in `core/native-services.ts`), webcam-directive 3.2.1
(the client photo dialog uses `getUserMedia`), angular-utils-pagination 0.9.1 (`shared/pagination.component.ts`),
angular-webstorage 0.14.0 (native `webStorage`), CKEditor 4 (replaced by ngx-editor in S9, decision D4), and every
AngularJS package (`angular*`, `angular-ui-bootstrap`, `angular-translate*`, `angular-dynamic-locale`, `ng-file-upload`,
`ng-scrollbar`, `q`, `@angular/upgrade`).
