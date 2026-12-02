import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { LEGACY_ROUTE_PATHS } from '../legacy-route-paths';

/**
 * ngRoute parity: routes declared with a trailing slash in app/scripts/routes.js (`/users/`, `/createuser/`,
 * `/loans/:loanId/reschedule/` …) redirected `#/users` → `#/users/`, so the address bar (and existing ContextQA URL
 * checks) always showed the trailing slash. The Angular router drops trailing slashes; restore them after navigation.
 */
const SLASHED: RegExp[] = LEGACY_ROUTE_PATHS.filter((p) => p.length > 1 && p.endsWith('/')).map(
  (p) => new RegExp('^' + p.slice(0, -1).replace(/:[^/]+/g, '[^/]+') + '$'),
);

export function needsTrailingSlash(path: string): boolean {
  return SLASHED.some((re) => re.test(path));
}

export function initTrailingSlashParity(): void {
  const router = inject(Router);
  const location = inject(Location);
  // `$location.path('/managefunds')` while on `#/managefunds/` was a real route change under ngRoute (the slash
  // redirect re-ran the route, e.g. Manage Funds reloads its list after adding a fund). The Angular router sees the
  // same URL and ignores it, so force the reload in that case.
  window.addEventListener('hashchange', () => {
    const full = location.path();
    const q = full.indexOf('?');
    const path = q >= 0 ? full.slice(0, q) : full;
    const current = router.url.split('?')[0];
    if (needsTrailingSlash(path) && (current === path || current === path + '/')) {
      void router.navigateByUrl(full, { onSameUrlNavigation: 'reload' });
    }
  });
  router.events.subscribe((e) => {
    if (!(e instanceof NavigationEnd)) return;
    const full = location.path();
    const q = full.indexOf('?');
    const path = q >= 0 ? full.slice(0, q) : full;
    if (needsTrailingSlash(path)) {
      location.replaceState(path + '/' + (q >= 0 ? full.slice(q) : ''));
    }
  });
}
