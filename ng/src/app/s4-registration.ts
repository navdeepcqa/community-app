import { SCREENS } from './lazy-route.component';
import { routeTemplate } from './features/organization/s2-routes';
import { S4_ROUTES, S4_SCREENS } from './features/products/s4-routes';

/**
 * Hybrid wiring for slice S4 (Products). Same mechanism as S1/S2: the legacy ngRoute router keeps owning the URL and
 * the 58 product `#/` routes are re-pointed at S1's lazy `<mifos-route>` host, which loads each screen's chunk on
 * first use. Every S4 screen receives all `$routeParams` (input `routeParams`), like the legacy controllers.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS4(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S4_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S4_ROUTES) {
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
