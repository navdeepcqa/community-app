import { allRouteDefs, buildRoutes, EMPTY_PATHS } from './app.routes';
import { LEGACY_ROUTE_PATHS } from './legacy-route-paths';
import { SCREENS } from './lazy-route.component';

describe('S10 Angular route table (replaces ngRoute)', () => {
  it('serves every legacy #/ route: a migrated screen or the empty view (dead on baseline)', () => {
    const served = new Set([...allRouteDefs().map((d) => d.path), ...EMPTY_PATHS]);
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
  });
});
