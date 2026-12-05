import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { QueryParams, serializeQuery } from './api-url';

/** Query values for {@link NavigationService.navigate} (null/undefined are left out). */
export type SearchParams = Readonly<Record<string, string | number | boolean | null | undefined>>;

/**
 * Route changes on the Angular Router (hash location, so addresses stay `#/…`), with the semantics the screens of the
 * original app relied on (`$location.path`, `$location.search`, `$route.reload`):
 * - `go(path)`: open `path` (a missing leading slash is added; a query string in `path` is kept);
 * - `navigate(path, search?)`: `$location.path(path)[.search(search)]` — without `search` the current query string
 *   stays, a trailing slash is dropped; `search` is serialised like URLSearchParams (spaces as `+`);
 * - `goWithQuery(path, query)`: `path?query` with the `$httpParamSerializer` encoding (sorted keys);
 * - `reload()`: the current screen is destroyed and created again on the same address;
 * - `search()`, `currentPath()`, `back()`, `scrollTo(id)`.
 */
@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly router = inject(Router);

  go(path: string): void {
    // ngRoute ignored a trailing slash in `$location.path('/a/b/')` for routes declared without one (the screens above pass
    // `…/actions/allocate/`); Angular's router would not match it. Drop it from the path part and keep the query string;
    // the trailing-slash parity handler puts it back for the routes the original declared with a slash.
    const q = path.indexOf('?');
    let p = q >= 0 ? path.slice(0, q) : path;
    const query = q >= 0 ? path.slice(q) : '';
    if (!p.startsWith('/')) {
      p = '/' + p;
    }
    if (p.length > 1 && p.endsWith('/')) {
      p = p.slice(0, -1);
    }
    // `(` and `)` are plain characters in a path (e.g. report names); the router would read them as an auxiliary outlet.
    p = p.replace(/\(/g, '%28').replace(/\)/g, '%29');
    void this.router.navigateByUrl(p + query);
  }

  navigate(path: string, search?: SearchParams): void {
    // like the hash-change navigation of `$location.path()` (Location.path() strips a trailing slash; the trailing-slash
    // parity handler puts it back for the routes declared with one)
    let p = path.startsWith('/') ? path : '/' + path;
    if (p.length > 1 && p.endsWith('/')) {
      p = p.slice(0, -1);
    }
    let url = p;
    if (!search && !p.includes('?')) {
      const hash = window.location.hash;
      const q = hash.indexOf('?');
      if (q >= 0 && q < hash.length - 1) {
        url = p + hash.slice(q);
      }
    } else if (search) {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(search)) {
        if (v !== null && v !== undefined) {
          q.set(k, String(v));
        }
      }
      const qs = q.toString();
      url = p + (qs ? '?' + qs : '');
    }
    void this.router.navigateByUrl(url);
  }

  goWithQuery(path: string, query: QueryParams): void {
    const qs = serializeQuery(query);
    this.go(path + (qs ? '?' + qs : ''));
  }

  /** `$route.reload()`: a hop through the `__reload` route without touching the address bar, then back. */
  reload(): void {
    const url = this.router.url;
    void this.router.navigateByUrl('/__reload', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  /** The current route's query parameters (`$location.search()`). */
  search(): Record<string, string> {
    const hash = window.location.hash.replace(/^#!?/, '');
    const q = hash.indexOf('?');
    return q >= 0 ? Object.fromEntries(new URLSearchParams(hash.slice(q + 1)).entries()) : {};
  }

  /** `$location.path()`: the current path without the query. */
  currentPath(): string {
    return this.router.url.split('?')[0];
  }

  back(): void {
    window.history.back();
  }

  /** "Top" links (`$location.hash(id); $anchorScroll()`): scrolls to the element, or to the top when it is missing. */
  scrollTo(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }
}
