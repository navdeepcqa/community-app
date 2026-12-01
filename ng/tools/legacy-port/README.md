# Legacy view/controller porting tools (slices S4, S7, S8…)

Used to port AngularJS screens mechanically (see `ng/README.md`, "Slice S4"). S4 owns the shared base; later slices
copy these files and add slice-specific fix-ups in their own `gen-sN.js`.

- `map-s4.js <app dir> <appendix-a-route-inventory.md>` → `s4-map.json`: each appendix A route with its legacy view,
  `ng-controller`s, API calls (from `ResourceFactoryProvider.js`), permissions and translation-key count.
- `conv.js` → AngularJS template → Angular template, directive for directive, plus what the legacy page gets from the
  browser and jQuery that Angular's compiler does not do:
  - jQuery's `htmlPrefilter` expansion of self-closed non-void tags (`<form-validate …/>` keeps its following siblings);
  - HTML implied end tags and implicit `<tbody>`/`<tr>` (Bootstrap 3 table styles);
  - AngularJS expression semantics (`a?.fn?.()` no-op calls, click handlers never cancel the click, `ng-repeat` +
    `ng-if` on one element).
- `port.js` → legacy controller body → `*.ctrl.ts` (unchanged code, minification-safe dialog annotations, implicit
  globals declared locally).
- `gen-s4.js` → writes `features/products/**` (template, ported controller, component) and `s4-routes.ts`.

Paths inside the scripts point at the slice worktree (`~/dev/contextQA/community-app-s4`); adjust them for another slice.
