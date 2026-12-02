import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ngFilter } from '../shared/ng-core-lite';
import { loadNgLocale } from './native-legacy';
import { API_VERSION_PATH, currentApiConfig } from './api-config';

/**
 * S10: Angular-native implementations of the AngularJS built-ins the legacy services and ported controllers use
 * (`$http`, `HttpService`, `$q`, `$timeout`, `$translate`, `$idle`, `$route`, `$sce`, …). They are handed to the
 * NativeLegacyInjector (core/legacy-services.ts) and served by LegacyBridgeService once AngularJS is gone.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface NativeDeps {
  http: HttpClient;
  rootScope: Any;
  location: Any;
  /** ngx-translate service (use / instant / currentLang). */
  translate: Any;
  /** Reloads the current route (Angular Router). */
  reloadRoute: () => void;
  /** `resourceShim(LegacyResourceFactory)` — the legacy ResourceFactory API. */
  resourceFactory: Any;
}

export const API_VERSION = '/fineract-provider/api/v1';
/** modules/configurations.js */
export const IDLE_DURATION = 30 * 60;
export const WARN_DURATION = 10;

export function createNativeHttp(http: HttpClient): Any {
  const defaults = { headers: { common: {} as Record<string, string> } };
  const $http: Any = (config: Any) => {
    const method = String(config.method ?? 'GET').toUpperCase();
    const headers = new HttpHeaders({ ...defaults.headers.common, ...(config.headers ?? {}) });
    // The legacy `$httpProvider` interceptors (host, tenant, auth, errors, loading indicator) applied to every `$http`
    // call. Controllers build absolute URLs from `$rootScope.hostUrl`; make them relative so apiInterceptor does the same.
    let url: string = config.url;
    const host = currentApiConfig().host;
    if (typeof url === 'string' && url.startsWith(host + API_VERSION_PATH)) {
      url = url.slice(host.length);
    }
    const params = config.params ? new HttpParams({ fromObject: config.params }) : undefined;
    return firstValueFrom(
      http.request(method, url, {
        body: config.data,
        headers,
        params,
        observe: 'response',
        responseType: config.responseType ?? 'json',
      }),
    ).then(
      (r: Any) => ({ data: r.body, status: r.status, headers: (n?: string) => (n ? r.headers.get(n) : r.headers), config }),
      (e: Any) => Promise.reject({ data: e.error, status: e.status, headers: (n?: string) => e.headers?.get?.(n), config }),
    );
  };
  for (const m of ['get', 'delete', 'head', 'jsonp']) {
    $http[m] = (url: string, config?: Any) => $http({ ...(config ?? {}), method: m, url });
  }
  for (const m of ['post', 'put', 'patch']) {
    $http[m] = (url: string, data?: Any, config?: Any) => $http({ ...(config ?? {}), method: m, url, data });
  }
  $http.defaults = defaults;
  return $http;
}

/** services/HttpServiceProvider.js, same header handling (Authorization / Fineract-Platform-TFA-Token). */
export function createNativeHttpService($http: Any): Any {
  const self: Any = {};
  for (const method of ['get', 'delete', 'head']) {
    self[method] = (url: string) => $http({ method: method.toUpperCase(), url });
  }
  for (const method of ['post', 'put']) {
    self[method] = (url: string, data: Any) => $http({ method: method.toUpperCase(), url, data });
  }
  self.setAuthorization = (key: string, isOauth?: boolean) => {
    $http.defaults.headers.common.Authorization = (isOauth ? 'bearer ' : 'Basic ') + key;
  };
  self.cancelAuthorization = () => {
    delete $http.defaults.headers.common.Authorization;
    delete $http.defaults.headers.common['Fineract-Platform-TFA-Token'];
  };
  self.setTwoFactorAccessToken = (token: string) => {
    $http.defaults.headers.common['Fineract-Platform-TFA-Token'] = token;
  };
  return self;
}

/** `$q` over native promises (defer/when/resolve/reject/all). */
export const nativeQ: Any = Object.assign(
  (resolver: (res: Any, rej: Any) => void) => new Promise(resolver),
  {
    defer() {
      let resolve!: (v: Any) => void;
      let reject!: (v: Any) => void;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      promise.catch(() => undefined);
      return { promise, resolve, reject, notify: () => undefined };
    },
    when: (v: Any) => Promise.resolve(v),
    resolve: (v: Any) => Promise.resolve(v),
    reject: (v: Any) => Promise.reject(v),
    all: (v: Any) => (Array.isArray(v) ? Promise.all(v) : Promise.all(Object.values(v))),
  },
);

/** `$timeout(fn, ms)` returning a promise with `$timeout.cancel(promise)`. */
export function createNativeTimeout(onTick: () => void): Any {
  const timers = new WeakMap<object, ReturnType<typeof setTimeout>>();
  const $timeout: Any = (fn?: () => Any, ms = 0) => {
    let id!: ReturnType<typeof setTimeout>;
    const promise: Any = new Promise((resolve) => {
      id = setTimeout(() => {
        resolve(typeof fn === 'function' ? fn() : undefined);
        onTick();
      }, ms);
    });
    timers.set(promise, id);
    return promise;
  };
  $timeout.cancel = (promise: Any) => {
    const id = promise && timers.get(promise);
    if (id) {
      clearTimeout(id);
      return true;
    }
    return false;
  };
  return $timeout;
}

/** angular-translate's `$translate` over ngx-translate (use / instant / proposedLanguage / refresh). */
export function createNativeTranslate(translate: Any, rootScope: Any): Any {
  const $translate: Any = (key: Any, params?: Any) => {
    if (Array.isArray(key)) {
      const out: Record<string, string> = {};
      for (const k of key) out[k] = translate.instant(k, params);
      return Promise.resolve(out);
    }
    return Promise.resolve(translate.instant(key, params));
  };
  $translate.instant = (key: Any, params?: Any) => translate.instant(key, params);
  $translate.use = (code?: string) => {
    if (code === undefined) return translate.currentLang;
    return firstValueFrom(translate.use(code)).then(() => {
      rootScope.$broadcast('$translateChangeSuccess', { language: code });
      return code;
    });
  };
  $translate.proposedLanguage = () => translate.currentLang;
  $translate.preferredLanguage = () => 'en';
  $translate.refresh = () => Promise.resolve();
  $translate.getTranslationTable = (lang?: string) => translate.translations?.[lang ?? translate.currentLang] ?? {};
  return $translate;
}

/**
 * ng-idle 0.3.5 `$idle`: after IDLE_DURATION seconds without user activity it broadcasts `$idleStart`, counts down
 * WARN_DURATION seconds (`$idleWarn`) and then `$idleTimeout`; activity broadcasts `$idleEnd`.
 */
export function createNativeIdle(rootScope: Any, idle = IDLE_DURATION, warn = WARN_DURATION): Any {
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let warnTimer: ReturnType<typeof setInterval> | null = null;
  let watching = false;
  let idling = false;
  const clear = () => {
    if (idleTimer) clearTimeout(idleTimer);
    if (warnTimer) clearInterval(warnTimer);
    idleTimer = warnTimer = null;
  };
  const startIdle = () => {
    idling = true;
    rootScope.$broadcast('$idleStart');
    let countdown = warn;
    warnTimer = setInterval(() => {
      countdown--;
      if (countdown <= 0) {
        clear();
        rootScope.$broadcast('$idleTimeout');
        return;
      }
      rootScope.$broadcast('$idleWarn', countdown);
    }, 1000);
  };
  const reset = () => {
    clear();
    idleTimer = setTimeout(startIdle, idle * 1000);
  };
  const onActivity = () => {
    if (!watching) return;
    if (idling) {
      idling = false;
      rootScope.$broadcast('$idleEnd');
    }
    reset();
  };
  for (const evt of ['mousemove', 'keydown', 'DOMMouseScroll', 'mousewheel', 'mousedown', 'touchstart']) {
    document.addEventListener(evt, onActivity, { passive: true });
  }
  return {
    watch() {
      watching = true;
      idling = false;
      reset();
    },
    unwatch() {
      watching = false;
      idling = false;
      clear();
    },
    running: () => watching,
    idling: () => idling,
  };
}

/** `$templateCache` (UIConfigService keeps its config promise there). */
export function createTemplateCache(): Any {
  const map = new Map<string, Any>();
  return { get: (k: string) => map.get(k), put: (k: string, v: Any) => map.set(k, v), remove: (k: string) => map.delete(k) };
}

/** Every native built-in by AngularJS name. */
export function createNativeBuiltins(deps: NativeDeps, onTick: () => void): Record<string, Any> {
  const $http = createNativeHttp(deps.http);
  const httpService = createNativeHttpService($http);
  const $sce = {
    trustAsResourceUrl: (v: Any) => v,
    trustAsHtml: (v: Any) => v,
    trustAsUrl: (v: Any) => v,
    getTrusted: (_t: Any, v: Any) => v,
    getTrustedResourceUrl: (v: Any) => v,
    RESOURCE_URL: 'resourceUrl',
    HTML: 'html',
  };
  const $anchorScroll: Any = (hash?: string) => {
    const el = hash ? document.getElementById(hash) : null;
    if (el) el.scrollIntoView();
    else window.scrollTo(0, 0);
  };
  return {
    $rootScope: deps.rootScope,
    $location: deps.location,
    $window: window,
    $document: [document],
    $log: console,
    $http,
    HttpService: httpService,
    httpService,
    $q: nativeQ,
    $timeout: createNativeTimeout(onTick),
    $interval: Object.assign((fn: () => void, ms: number) => setInterval(() => (fn(), onTick()), ms), { cancel: (id: Any) => clearInterval(id) }),
    $templateCache: createTemplateCache(),
    $translate: createNativeTranslate(deps.translate, deps.rootScope),
    $filter: ngFilter,
    dateFilter: (...a: Any[]) => ngFilter('date')(...a),
    $sce,
    $anchorScroll,
    $route: { reload: () => deps.reloadRoute() },
    $idle: createNativeIdle(deps.rootScope),
    tmhDynamicLocale: { set: (code: string) => loadNgLocale(code) },
    ResourceFactory: deps.resourceFactory,
    resourceFactory: deps.resourceFactory,
    API_VERSION,
    IDLE_DURATION,
    WARN_DURATION,
    KEEPALIVE_INTERVAL: 15 * 60,
    SECURITY: 'basicauth',
    webStorage: createWebStorage(),
  };
}

/**
 * angular-webstorage, local storage. The legacy app configured a `mifosX` prefix (webstorage-configuration.js) but it
 * never took effect for webStorage: the baseline stores the session as plain `sessionData` (BR-9 storage parity).
 */
export function createWebStorage(prefix = ''): Any {
  const key = (k: string) => (prefix ? `${prefix}.${k}` : k);
  return {
    isSupported: true,
    add(k: string, v: Any) {
      localStorage.setItem(key(k), JSON.stringify(v));
      return true;
    },
    get(k: string) {
      const raw = localStorage.getItem(key(k));
      if (raw === null) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    },
    remove(k: string) {
      localStorage.removeItem(key(k));
      return true;
    },
    clear() {
      Object.keys(localStorage)
        .filter((k) => (prefix ? k.startsWith(prefix + '.') : k === 'sessionData'))
        .forEach((k) => localStorage.removeItem(k));
    },
  };
}
