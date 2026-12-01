import { SCREENS } from './lazy-route.component';
import { routeTemplate } from './features/organization/s2-routes';
import { S5_ROUTES, S5_SCREENS } from './features/clients/s5-routes';

/**
 * Hybrid wiring for slice S5 (Clients, Groups, Centers). Same mechanism as S1/S2: the legacy ngRoute router keeps
 * owning the `#/` URL, and the listed routes are re-pointed at the lazy `<mifos-route>` host. `$routeParams` (which
 * includes query parameters such as `?groupId=`) is copied to the route scope and mapped to screen inputs per route.
 *
 * Not re-pointed (kept identical on purpose): `/clientclosedloanaccount/:clientId`, `/clientclosedsavingaccount/:clientId`,
 * `/groupclosedloanaccount/:groupId`, `/groupclosedsavingaccount/:groupId`. Their templates do not exist in the
 * application, so on the baseline the template request fails and the previous screen stays; the legacy router keeps
 * that behaviour (see build-s5.md).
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
