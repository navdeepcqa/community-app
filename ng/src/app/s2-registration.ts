import { SCREENS } from './lazy-route.component';
import { S2_ROUTES, S2_SCREENS, routeTemplate } from './features/organization/s2-routes';

/**
 * Hybrid wiring for slice S2 (Organization). Same mechanism as S1: the legacy ngRoute router keeps owning the URL
 * (addresses, query parameters, back/forward and reload unchanged) and the listed `#/` routes are re-pointed at
 * S1's lazy `<mifos-route>` host, which loads each screen's chunk on first use. Route parameters are copied onto the
 * route scope as `routeParams` and mapped to screen inputs per route (see s2-routes.ts).
 *
 * The SMS campaign create/view/edit routes (S2-R033..R035) are not re-pointed yet and stay on AngularJS.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS2(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S2_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S2_ROUTES) {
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
