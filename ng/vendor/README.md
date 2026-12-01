# Vendored legacy libraries (slice S0b)

The AngularJS app keeps every library version it was served with by the Bower build of slice S0a. Most of them
now come from npm at that exact version (see `package.json`). The libraries below are vendored. Either they are
not published on npm at that version, or, for d3, the npm package cannot be installed. Each file is the one the S0a
build served (taken from image `mifos-community-app:ng-s0a1-57bb2bcb`), next to its licence.

| Library | Version | File | Licence | Why vendored |
|---|---|---|---|---|
| d3 | 3.3.13 | `d3/3.3.13/d3.min.js` | BSD-3-Clause (`LICENSE`, from the npm tarball) | The npm package installs an old jsdom whose native `contextify` build fails on current Node |
| nvd3 | 1.1.15-beta | `nvd3/1.1.15-beta/nv.d3.min.js` | Apache-2.0 (`LICENSE.md`) | Not on npm at this version |
| ng-idle | 0.3.5 | `ng-idle/0.3.5/angular-idle.min.js` | MIT (`LICENSE`) | Not on npm at this version |
| webcam-directive | 3.2.1 | `webcam-directive/3.2.1/webcam.min.js` | MIT (`LICENSE`) | Not on npm at this version |
| angular-utils-pagination (dirPagination) | 0.9.1 | `angular-utils-pagination/0.9.1/dirPagination.min.js`, `dirPagination.tpl.html` | MIT (`LICENSE`) | Not on npm at this version. The template is served at `bower_components/angular-utils-pagination/dirPagination.tpl.html`, as before |
| angular-webstorage (Fredric Rylander) | 0.14.0 | `angular-webstorage/0.14.0/angular-webstorage.min.js` | MIT (`LICENSE`, from the source header) | npm `angular-webstorage` is a different library |

Removed with RequireJS, not vendored: `requirejs`, `require-css` and `almond` (loaders). Also removed:
`angular-mocks`, `angular-animate` and `angular-touch`, which the production build never loaded or used. CKEditor
comes from npm `ckeditor4` 4.23.0 (GPL-2.0 OR LGPL-2.1 OR MPL-1.1), the newest open-source release. The Bower
range resolved to 4.25.1, the commercial LTS line, which the spec rules out.
