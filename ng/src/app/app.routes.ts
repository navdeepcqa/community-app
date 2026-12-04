import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Route, Routes } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { LazyRouteComponent, SCREENS } from './lazy-route.component';
import { MigratedRoute } from './features/organization/s2-routes';
import { S1_ROUTES, S3_ROUTES, S6_ROUTES } from './route-tables';
import { S2_ROUTES, S2_SCREENS } from './features/organization/s2-routes';
import { S3_SCREENS } from './features/admin-system/screens';
import { S4_ROUTES, S4_SCREENS } from './features/products/s4-routes';
import { S5_ROUTES, S5_SCREENS } from './features/clients/s5-routes';
import { S6_SCREENS } from './features/loans/screens';
import { S7_ROUTES, S7_SCREENS } from './features/savings/s7-routes';
import { S8_ROUTES, S8_SCREENS } from './features/accounting/s8-routes';
import { S9_ROUTES, S9_SCREENS } from './features/reports/s9-routes';

/**
 * S10: the Angular router replaces ngRoute. Every legacy `#/` route (app/scripts/routes.js, 369 paths) maps to the
 * same lazily loaded screen it used in the hybrid (S1–S9 route tables), with the same route parameters (path params
 * merged with query params, like `$routeParams`). Hash location keeps the URLs `#/…` unchanged.
 */
Object.assign(SCREENS, S2_SCREENS, S3_SCREENS, S4_SCREENS, S5_SCREENS, S6_SCREENS, S7_SCREENS, S8_SCREENS, S9_SCREENS);

interface RouteDef {
  path: string;
  screen: string;
  withId?: boolean;
  inputs?: Record<string, string>;
  statics?: Record<string, string>;
}

/** S1 routes are template strings (`<mifos-route [screen]="'x'" …>`); read the screen key back. */
function fromS1(): RouteDef[] {
  return S1_ROUTES.map((r) => ({ path: r.path, screen: /\[screen\]="'([^']+)'"/.exec(r.template)![1], withId: r.withId }));
}

function fromMigrated(routes: MigratedRoute[]): RouteDef[] {
  return routes.map((r) => ({ path: r.path, screen: r.screen, inputs: r.inputs, statics: r.statics }));
}

/** Later slices override earlier ones on the same path, like successive `$routeProvider.when` calls. */
export function allRouteDefs(): RouteDef[] {
  const byPath = new Map<string, RouteDef>();
  for (const def of [
    ...fromS1(),
    ...fromMigrated(S2_ROUTES),
    ...fromMigrated(S3_ROUTES),
    ...fromMigrated(S4_ROUTES),
    ...fromMigrated(S5_ROUTES),
    ...fromMigrated(S6_ROUTES),
    ...fromMigrated(S7_ROUTES),
    ...fromMigrated(S8_ROUTES),
    ...fromMigrated(S9_ROUTES),
  ]) {
    byPath.set(def.path, def);
  }
  return [...byPath.values()];
}

/** Hosts one migrated screen for the current route (replaces the ngRoute template + RouteParamsController). */
@Component({
  selector: 'mifos-route-host',
  standalone: true,
  imports: [LazyRouteComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<mifos-route
    [screen]="def.screen"
    [routeId]="routeId()"
    [params]="routeParams()"
    [inputs]="def.inputs ?? null"
    [statics]="def.statics ?? null"
  ></mifos-route>`,
})
export class RouteHostComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly def = this.route.snapshot.data['def'] as RouteDef;
  /** Route `:id` for S1 screens that take an office id. */
  protected readonly routeId = () => {
    const id = this.routeParams()?.['id'];
    return this.def.withId && id !== undefined && id !== null ? String(id) : null;
  };
  /** `$routeParams`: query parameters overlaid by path parameters. */
  protected readonly routeParams = toSignal(
    combineLatest([this.route.params, this.route.queryParams]).pipe(map(([p, q]) => ({ ...q, ...p }) as Record<string, unknown>)),
    { initialValue: null },
  );
}

/** Transient view for the `__reload` hop (`$route.reload()`): renders nothing. */
@Component({ selector: 'mifos-empty-route', standalone: true, template: '' })
export class EmptyRouteComponent {}

/** The app's 404 page (port of `views/errors/404.html`): unknown routes and the dead routes below, with a link home. */
@Component({
  selector: 'mifos-not-found',
  standalone: true,
  templateUrl: './not-found.html',
})
export class NotFoundComponent {}

/**
 * Routes the original app declared but whose templates never existed (S5-R013/014/032/033, S4-R037, expertsearch):
 * the original showed a blank view. S11: they show the normal 404 page instead, with links back and to the home page.
 */
export const DEAD_PATHS = [
  '/clientclosedloanaccount/:clientId',
  '/clientclosedsavingaccount/:clientId',
  '/groupclosedloanaccount/:groupId',
  '/groupclosedsavingaccount/:groupId',
  '/expertsearch',
  '/loan/:id/viewcollateraldata/:collateralId',
];

export function buildRoutes(): Routes {
  const routes: Route[] = allRouteDefs().map((def) => ({
    // ngRoute redirects `/users` ↔ `/users/`; Angular matches both against the path without the trailing slash.
    path: def.path.replace(/^\//, '').replace(/\/$/, ''),
    pathMatch: 'full',
    component: RouteHostComponent,
    data: { def },
  }));
  for (const p of DEAD_PATHS) {
    routes.push({ path: p.replace(/^\//, ''), pathMatch: 'full', component: NotFoundComponent });
  }
  // `$route.reload()` (native): a transient hop so the current screen is re-created.
  routes.push({ path: '__reload', component: EmptyRouteComponent });
  routes.push({ path: '**', component: NotFoundComponent });
  return routes;
}
