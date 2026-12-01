import { downgradeComponent, downgradeInjectable } from '@angular/upgrade/static';
import { LocalStorageService } from './core/local-storage.service';
import { PermissionService } from './core/permission.service';
import { SessionService } from './core/session.service';
import { LazyRouteComponent } from './lazy-route.component';
import { LoginFormComponent, LoginResetPasswordComponent } from './login/login.components';

/**
 * Hybrid wiring for slice S1 (spec §5 P2, §10 S1).
 *
 * Runs after the legacy app has registered its modules and before `UpgradeModule.bootstrap`:
 * - downgrades the migrated components and the shared Angular services into the legacy `MifosX_Application` module;
 * - points the migrated `#/` routes at the Angular components. The legacy ngRoute router keeps owning the URL, so the
 *   addresses, query parameters, back/forward and reload behave exactly as before. These `.when()` calls run after
 *   routes.js and replace only the listed routes.
 */
export interface MigratedRoute {
  path: string;
  template: string;
  /** Copies `$routeParams.id` onto the route scope for components that take an id. */
  withId?: boolean;
}

export const S1_ROUTES: MigratedRoute[] = [
  { path: '/offices', template: `<mifos-route [screen]="'office-list'"></mifos-route>` },
  { path: '/createoffice', template: `<mifos-route [screen]="'office-edit'"></mifos-route>` },
  { path: '/editoffice/:id', template: `<mifos-route [screen]="'office-edit'" [route-id]="routeId"></mifos-route>`, withId: true },
  { path: '/viewoffice/:id', template: `<mifos-route [screen]="'office-view'" [route-id]="routeId"></mifos-route>`, withId: true },
  { path: '/', template: `<mifos-route [screen]="'home'"></mifos-route>` },
  { path: '/home', template: `<mifos-route [screen]="'home'"></mifos-route>` },
  { path: '/login', template: `<mifos-route [screen]="'login'"></mifos-route>` },
  { path: '/richdashboard', template: `<mifos-route [screen]="'rich-dashboard'"></mifos-route>` },
  { path: '/tasks', template: `<mifos-route [screen]="'tasks'"></mifos-route>` },
  { path: '/nav/offices', template: `<mifos-route [screen]="'nav-offices'"></mifos-route>` },
  { path: '/profile', template: `<mifos-route [screen]="'profile'"></mifos-route>` },
  { path: '/help', template: `<mifos-route [screen]="'help'"></mifos-route>` },
  { path: '/notifications', template: `<mifos-route [screen]="'notifications'"></mifos-route>` },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS1(angularjs: any, moduleName: string, onInjector?: (injector: any) => void): void {
  const app = angularjs.module(moduleName);

  // Hand the AngularJS injector to Angular before the first route renders (run blocks run before the first digest).
  if (onInjector) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    app.run(['$injector', (injector: any) => onInjector(injector)]);
  }

  app
    // One downgraded host for every migrated screen; the screen code is loaded on first use (lazy-route.component.ts).
    .directive('mifosRoute', downgradeComponent({ component: LazyRouteComponent }))
    // Sign-in forms of index.html: rendered at start-up, so they are part of the start-up bundle.
    .directive('mifosLoginForm', downgradeComponent({ component: LoginFormComponent }))
    .directive('mifosLoginResetPassword', downgradeComponent({ component: LoginResetPasswordComponent }))
    .factory('ngLocalStorage', downgradeInjectable(LocalStorageService))
    .factory('ngPermissions', downgradeInjectable(PermissionService))
    .factory('ngSession', downgradeInjectable(SessionService));

  app.config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S1_ROUTES) {
        $routeProvider.when(route.path, {
          template: route.template,
          controller: route.withId
            ? [
                '$scope',
                '$routeParams',
                // A plain function: AngularJS instantiates route controllers with `new`.
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                function RouteIdController(scope: any, params: any) {
                  scope.routeId = params.id;
                },
              ]
            : undefined,
        });
      }
    },
  ]);
}
