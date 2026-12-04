import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Navigation for the migrated screens, on the Angular Router (hash location, so URLs stay `#/…`).
 *
 * - `go(path)` is the legacy `$location.path(path)`: a path without a leading slash gets one, like `$location` did.
 * - `reload()` is `$route.reload()`: the current screen is destroyed and created again on the same URL (a hop through
 *   the `__reload` route without touching the address bar, as `app.config.ts` does for the remaining legacy code).
 * - `back()` is `window.history.back()`.
 */
@Injectable({ providedIn: 'root' })
export class AppNav {
  private readonly router = inject(Router);

  go(path: string): void {
    const url = path.startsWith('/') ? path : '/' + path;
    void this.router.navigateByUrl(url);
  }

  reload(): void {
    const url = this.router.url;
    void this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  back(): void {
    window.history.back();
  }
}
