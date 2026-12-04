import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { allRouteDefs, buildRoutes, DEAD_PATHS, EmptyRouteComponent, NotFoundComponent } from './app.routes';
import { LEGACY_ROUTE_PATHS } from './legacy-route-paths';
import { SCREENS } from './lazy-route.component';

describe('S10 Angular route table (replaces ngRoute)', () => {
  it('serves every legacy #/ route: a migrated screen or the 404 page (dead on baseline)', () => {
    const served = new Set([...allRouteDefs().map((d) => d.path), ...DEAD_PATHS]);
    const missing = LEGACY_ROUTE_PATHS.filter((p) => !served.has(p));
    expect(LEGACY_ROUTE_PATHS.length).toBe(369);
    expect(missing).toEqual([]);
  });

  it('points every migrated route at a known lazy screen', () => {
    const unknown = allRouteDefs().filter((d) => !SCREENS[d.screen]).map((d) => `${d.path} → ${d.screen}`);
    expect(unknown).toEqual([]);
  });

  it('ends with the 404 fallback (views/errors/404.html)', () => {
    const routes = buildRoutes();
    expect(routes[routes.length - 1].path).toBe('**');
    expect(routes[routes.length - 1].component).toBe(NotFoundComponent);
  });

  it('S11: routes the 6 dead baseline routes to the 404 page, not a blank view', () => {
    const routes = buildRoutes();
    expect(DEAD_PATHS.length).toBe(6);
    for (const p of DEAD_PATHS) {
      const route = routes.find((r) => r.path === p.replace(/^\//, ''));
      expect(route?.component, p).toBe(NotFoundComponent);
    }
    expect(routes.find((r) => r.path === '__reload')?.component).toBe(EmptyRouteComponent);
  });

  it('S11: a dead route renders the 404 page with a link back to the home page', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(buildRoutes())] });
    const harness = await RouterTestingHarness.create();
    for (const url of ['/expertsearch', '/clientclosedloanaccount/1', '/loan/1/viewcollateraldata/2', '/no-such-route']) {
      await harness.navigateByUrl(url);
      const el = harness.routeNativeElement as HTMLElement;
      expect(el.querySelector('h1')?.textContent, url).toContain('404 ERROR');
      expect(el.querySelector('a[href="#/home"]')?.textContent?.trim(), url).toBe('home page');
    }
  });
});
