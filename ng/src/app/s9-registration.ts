import { SCREENS } from './lazy-route.component';
import { routeTemplate } from './features/organization/s2-routes';
import { S9_ROUTES, S9_SCREENS } from './features/reports/s9-routes';

/**
 * Hybrid wiring for slice S9 (Reports & misc.). Same mechanism as S1/S2: the legacy ngRoute router keeps owning the URL and
 * the 23 reports, templates, surveys, collection-sheet, search and self-service `#/` routes are re-pointed at S1's lazy `<mifos-route>` host, which loads each screen's chunk on
 * first use. Every S9 screen receives all `$routeParams` (input `routeParams`), like the legacy controllers.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS9(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S9_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S9_ROUTES) {
        $routeProvider.when(route.path, {
          template: routeTemplate(route),
          controller: [
            '$scope',
            '$routeParams',
            // A plain function: AngularJS instantiates route controllers with `new`.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            function RouteParamsController(scope: any, params: any) {
              scope.routeParams = params;
            },
          ],
        });
      }
    },
  ]);
}
