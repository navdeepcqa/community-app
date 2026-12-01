import { SCREENS } from './lazy-route.component';
import { routeTemplate } from './features/organization/s2-routes';
import { S7_ROUTES, S7_SCREENS } from './features/savings/s7-routes';

/**
 * Hybrid wiring for slice S7 (Savings, Deposits, Shares, Transfers). Same mechanism as S1/S2/S4: the legacy ngRoute
 * router keeps owning the URL and the 49 `#/` routes are re-pointed at S1's lazy `<mifos-route>` host, which loads
 * each screen's chunk on first use. Every S7 screen receives all `$routeParams` (input `routeParams`).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS7(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S7_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S7_ROUTES) {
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
