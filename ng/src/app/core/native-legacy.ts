import { ngFilter, ngLocale, ngParse } from '../shared/ng-core-lite';

/**
 * S10: Angular-native stand-ins for the AngularJS services the ported screens ask the LegacyBridgeService for.
 * While the hybrid runs, the real AngularJS injector wins; once AngularJS is removed these serve the same API.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** Minimal `$rootScope`: events plus async application; screens use it as the prototype of their scope. */
export function createNativeRootScope(onAsync: () => void): Any {
  const listeners = new Map<string, Set<(...args: Any[]) => void>>();
  const root: Any = {
    $$phase: null,
    $id: 1,
    $root: null as Any,
    $parent: null,
    $on(event: string, fn: (...args: Any[]) => void) {
      let set = listeners.get(event);
      if (!set) {
        set = new Set();
        listeners.set(event, set);
      }
      set.add(fn);
      return () => set!.delete(fn);
    },
    $broadcast(event: string, ...args: Any[]) {
      const evt = { name: event, targetScope: root, defaultPrevented: false, preventDefault() { evt.defaultPrevented = true; } };
      for (const fn of [...(listeners.get(event) ?? [])]) {
        fn(evt, ...args);
      }
      onAsync();
      return evt;
    },
    $emit(event: string, ...args: Any[]) {
      return root.$broadcast(event, ...args);
    },
    $apply(fn?: Any) {
      const out = typeof fn === 'function' ? fn(root) : typeof fn === 'string' ? ngParse(fn)(root) : undefined;
      onAsync();
      return out;
    },
    $applyAsync(fn?: Any) {
      Promise.resolve().then(() => root.$apply(fn));
    },
    $evalAsync(fn?: Any) {
      root.$applyAsync(fn);
    },
    $eval(expr: Any, locals?: Any) {
      return ngParse(expr)(root, locals);
    },
    $digest() {
      onAsync();
    },
    $watch() {
      return () => undefined;
    },
    $new() {
      return Object.create(root);
    },
  };
  root.$root = root;
  return root;
}

/** `$location` over the hash URL (`#/path?query`), the same addresses ngRoute used. */
export function createNativeLocation(): Any {
  // AngularJS applied $location changes once, at the end of the digest, so `path(a).search(b)` produced ONE address
  // change (`#/a?b`). Writing window.location.hash on every call lets the router start (and cancel) a navigation to the
  // intermediate URL, which lost the query (`/run_report/X` without `?reportId=…&type=…`). Keep the pending URL here
  // and write it once in a microtask; reads see the pending URL, like $location did.
  let pending: string | null = null;
  const parse = () => {
    const hash = pending ?? (window.location.hash.replace(/^#!?/, '') || '/');
    const [path, query = ''] = hash.split('?');
    return { path: path || '/', query };
  };
  const write = (url: string) => {
    const first = pending === null;
    pending = url;
    if (first) {
      queueMicrotask(() => {
        const next = pending;
        pending = null;
        if (next !== null && window.location.hash.replace(/^#!?/, '') !== next) {
          window.location.hash = '#' + next;
        }
      });
    }
  };
  const loc: Any = {
    path(p?: string) {
      if (p === undefined) {
        return parse().path;
      }
      write(p.startsWith('/') ? p : '/' + p);
      return loc;
    },
    url(u?: string) {
      if (u === undefined) {
        const { path, query } = parse();
        return query ? `${path}?${query}` : path;
      }
      write(u);
      return loc;
    },
    search(key?: Any, value?: Any) {
      const params = new URLSearchParams(parse().query);
      if (key === undefined) {
        return Object.fromEntries(params.entries());
      }
      const { path } = parse();
      if (typeof key === 'object') {
        const next = new URLSearchParams();
        for (const [k, v] of Object.entries(key)) {
          if (v !== null && v !== undefined) next.set(k, String(v));
        }
        write(path + (next.toString() ? '?' + next.toString() : ''));
        return loc;
      }
      if (value === null) params.delete(key);
      else params.set(key, String(value));
      write(path + (params.toString() ? '?' + params.toString() : ''));
      return loc;
    },
    replace() {
      return loc;
    },
    absUrl() {
      return window.location.href;
    },
    hash() {
      return '';
    },
  };
  return loc;
}

/** The native services by AngularJS name. `$filter` and `$parse` come from the vendored AngularJS core. */
export function nativeLegacyService(name: string, rootScope: Any, location: Any): Any {
  switch (name) {
    case '$parse':
      return ngParse;
    case '$filter':
      return ngFilter;
    case 'dateFilter':
      return ngFilter('date');
    case 'numberFilter':
      return ngFilter('number');
    case 'currencyFilter':
      return ngFilter('currency');
    case 'orderByFilter':
      return ngFilter('orderBy');
    case 'filterFilter':
      return ngFilter('filter');
    case 'limitToFilter':
      return ngFilter('limitTo');
    case '$locale':
      return ngLocale();
    case '$rootScope':
      return rootScope;
    case '$location':
      return location;
    default:
      return null;
  }
}

/**
 * `tmhDynamicLocale.set(code)` replacement: loads `angular/i18n/locale_<code>.json` (generated from the same
 * angular-locale_<code>.js files by ng/tools/locales-to-json.mjs) into the vendored core, so dates and numbers use the
 * same locale data as before. Falls back to the built-in en-us data if the file is missing.
 */
export async function loadNgLocale(code: string, fetchJson: (url: string) => Promise<Any> = defaultFetchJson): Promise<void> {
  const { setNgLocale } = await import('../shared/ng-core-lite');
  try {
    setNgLocale(await fetchJson(`angular/i18n/locale_${code}.json`));
  } catch {
    setNgLocale(null);
  }
}

async function defaultFetchJson(url: string): Promise<Any> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }
  return response.json();
}
