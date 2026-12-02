import { SCREENS } from './lazy-route.component';
import { routeTemplate } from './features/organization/s2-routes';
import { S5_ROUTES, S5_SCREENS } from './features/clients/s5-routes';

/**
 * Hybrid wiring for slice S5 (Clients, Groups, Centers). Same mechanism as S1/S2: the legacy ngRoute router keeps owning the URL and
 * the 43 S5 `#/` routes are re-pointed at S1's lazy `<mifos-route>` host, which loads each screen's chunk on
 * first use. Every S5 screen receives all `$routeParams` (input `routeParams`), like the legacy controllers.
 *
 * Not re-pointed (kept identical on purpose): `/clientclosedloanaccount/:clientId`, `/clientclosedsavingaccount/:clientId`,
 * `/groupclosedloanaccount/:groupId`, `/groupclosedsavingaccount/:groupId`. routes.js points them at view files that
 * do not exist, so the baseline renders an empty view (template 404); staying legacy keeps that.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS5(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S5_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S5_ROUTES) {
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
