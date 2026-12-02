import { HttpClient } from '@angular/common/http';
import { Injectable, NgZone, inject } from '@angular/core';
import { Observable, Observer, Subscription } from 'rxjs';
import { LEGACY_RESOURCES } from './legacy-resources';

/**
 * Port of the legacy `ResourceFactory` (app/scripts/services/ResourceFactoryProvider.js) on top of HttpClient, for the
 * screens migrated from S3 onward. The resource definitions are generated from the legacy file
 * (tools/gen-legacy-resources.cjs → legacy-resources.ts), and the request building is a port of AngularJS 1.8
 * `$resource` + `$http`'s default parameter serialiser, so every migrated screen sends exactly the baseline requests:
 * same path (`:param` substitution, `@field` defaults read from the body, trailing slashes stripped), same query string
 * (sorted keys, arrays repeated, AngularJS encoding), same method and body. Host, tenant header and Authorization are
 * added by `apiInterceptor`.
 *
 * Usage mirrors the legacy controllers: `rf.codeResources.getAllCodes()` / `rf.codeResources.update({codeId: 1}, body)`
 * return Observables instead of taking callbacks.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface ResourceAction {
  method: string;
  params?: Record<string, Any>;
  isArray?: boolean;
  hasBody?: boolean;
  cache?: boolean;
}

export interface ResourceDefinition {
  url: string;
  paramDefaults: Record<string, Any>;
  actions: Record<string, ResourceAction>;
}

/**
 * Observable returned by resource actions. Like `$resource` callbacks, a call without an error callback does not
 * raise an unhandled error: the failure is already shown to the user by `apiInterceptor` (`<mifos-api-validate>`),
 * exactly as on the baseline, so the console stays as clean as the baseline's.
 */
export class ResourceObservable<T> extends Observable<T> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  override subscribe(observerOrNext?: Partial<Observer<T>> | ((value: T) => void) | null, ...rest: any[]): Subscription {
    if (rest.length) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (super.subscribe as any)(observerOrNext, ...rest);
    }
    if (typeof observerOrNext === 'function' || observerOrNext === undefined || observerOrNext === null) {
      return super.subscribe({ next: observerOrNext ?? undefined, error: () => undefined });
    }
    if (!observerOrNext.error) {
      return super.subscribe({ ...observerOrNext, error: () => undefined });
    }
    return super.subscribe(observerOrNext);
  }
}

export type ResourceMethod = (params?: Record<string, Any> | null, data?: Any) => Observable<Any>;
export type Resource = Record<string, ResourceMethod>;

const DEFAULT_ACTIONS: Record<string, ResourceAction> = {
  get: { method: 'GET' },
  save: { method: 'POST' },
  query: { method: 'GET', isArray: true },
  remove: { method: 'DELETE' },
  delete: { method: 'DELETE' },
};

/** AngularJS `encodeUriQuery`. */
export function encodeUriQuery(val: string, pctEncodeSpaces = false): string {
  return encodeURIComponent(val)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%20/g, pctEncodeSpaces ? '%20' : '+');
}

/** AngularJS `encodeUriSegment`. */
export function encodeUriSegment(val: string): string {
  return encodeUriQuery(val, true).replace(/%26/gi, '&').replace(/%3D/gi, '=').replace(/%2B/gi, '+');
}

function serializeValue(v: Any): string {
  if (v !== null && typeof v === 'object') {
    return v instanceof Date ? v.toISOString() : JSON.stringify(v);
  }
  return String(v);
}

/** AngularJS `$httpParamSerializer` (the default): sorted keys, null/undefined skipped, arrays repeated. */
export function serializeParams(params: Record<string, Any> | null | undefined): string {
  if (!params) {
    return '';
  }
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined || typeof value === 'function') {
      continue;
    }
    if (Array.isArray(value)) {
      for (const v of value) {
        parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(v)));
      }
    } else {
      parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(value)));
    }
  }
  return parts.join('&');
}

/** `angular.toJson` semantics on a request body: `$$`-prefixed keys are left out (AngularJS internals). */
export function toJsonValue(data: Any): Any {
  if (data === undefined || data === null || typeof data !== 'object') {
    return data;
  }
  return JSON.parse(JSON.stringify(data, (key, v) => (typeof key === 'string' && key.charAt(0) === '$' && key.charAt(1) === '$' ? undefined : v)));
}

function lookupDottedPath(obj: Any, path: string): Any {
  return path.split('.').reduce((o, key) => (o !== null && o !== undefined ? o[key] : undefined), obj);
}

/** `$resource` Route.setUrlParams: builds the final URL and the query parameters. */
export function buildUrl(template: string, params: Record<string, Any>): { url: string; query: Record<string, Any> } {
  const urlParams: Record<string, { isQueryParamValue: boolean }> = {};
  for (const param of template.split(/\W/)) {
    if (param && !/^\d+$/.test(param) && new RegExp('(^|[^\\\\]):' + param + '(\\W|$)').test(template)) {
      urlParams[param] = { isQueryParamValue: new RegExp('\\?.*=:' + param + '(?:\\W|$)').test(template) };
    }
  }
  let url = template.replace(/\\:/g, ':');
  for (const [urlParam, info] of Object.entries(urlParams)) {
    const val = Object.prototype.hasOwnProperty.call(params, urlParam) ? params[urlParam] : undefined;
    if (val !== undefined && val !== null) {
      const encoded = info.isQueryParamValue ? encodeUriQuery(String(val), true) : encodeUriSegment(String(val));
      url = url.replace(new RegExp(':' + urlParam + '(\\W|$)', 'g'), (_m, p1) => encoded + p1);
    } else {
      url = url.replace(new RegExp('(/?):' + urlParam + '(\\W|$)', 'g'), (_m, leading, tail) =>
        tail.charAt(0) === '/' ? tail : leading + tail,
      );
    }
  }
  url = url.replace(/\/+$/, '') || '/';
  url = url.replace(/\/\.(?=\w+($|\?))/, '.').replace(/\/\\\./, '/.');
  const query: Record<string, Any> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!urlParams[key]) {
      query[key] = value;
    }
  }
  return { url, query };
}

function extractParams(defaults: Record<string, Any>, actionParams: Record<string, Any>, data: Any): Record<string, Any> {
  const ids: Record<string, Any> = { ...defaults, ...actionParams };
  const out: Record<string, Any> = {};
  for (const [key, value] of Object.entries(ids)) {
    const v = typeof value === 'function' ? value(data) : value;
    out[key] = typeof v === 'string' && v.charAt(0) === '@' ? lookupDottedPath(data, v.slice(1)) : v;
  }
  return out;
}

@Injectable()
export class ResourceFactory {
  private readonly http = inject(HttpClient);
  private readonly zone = inject(NgZone);
  private readonly cache = new Map<string, Resource>();

  /** The resource with the legacy name (e.g. `codeResources`). */
  resource(name: string): Resource {
    let r = this.cache.get(name);
    if (!r) {
      const def = LEGACY_RESOURCES[name];
      if (!def) {
        throw new Error('[mifos-ng] unknown legacy resource ' + name);
      }
      r = this.define(def);
      this.cache.set(name, r);
    }
    return r;
  }

  define(def: ResourceDefinition): Resource {
    const actions = { ...DEFAULT_ACTIONS, ...def.actions };
    const resource: Resource = {};
    for (const [name, action] of Object.entries(actions)) {
      resource[name] = (params?: Record<string, Any> | null, data?: Any) => this.call(def, action, params ?? {}, data);
    }
    return resource;
  }

  request(def: ResourceDefinition, action: ResourceAction, params: Record<string, Any>, data?: Any): { method: string; url: string; body: Any } {
    const method = action.method.toUpperCase();
    const hasBody = action.hasBody ?? /^(POST|PUT|PATCH)$/.test(method);
    // `angular.toJson` body (keys starting with `$$`, e.g. `$$hashKey`, are dropped); `@field` defaults read the data
    // argument even for GET/DELETE, like angular-resource (`getAll(params, {productId}, cb)`, slice S4 dividends).
    const body = hasBody ? toJsonValue(data) : undefined;
    const all = { ...extractParams(def.paramDefaults, action.params ?? {}, data), ...params };
    const { url, query } = buildUrl(def.url, all);
    const qs = serializeParams(query);
    return { method, url: qs ? url + (url.indexOf('?') >= 0 ? '&' : '?') + qs : url, body };
  }

  private call(def: ResourceDefinition, action: ResourceAction, params: Record<string, Any>, data?: Any): Observable<Any> {
    const req = this.request(def, action, params, data);
    const http$ = this.http.request(req.method, req.url, { body: req.body ?? null });
    // Like `$http` callbacks (always inside a digest): deliver results inside the Angular zone, so the screen and the
    // legacy app are refreshed after the callback has updated the screen state (the response itself may resolve outside
    // the zone with the fetch backend).
    return new ResourceObservable<Any>((subscriber) => {
      const sub = http$.subscribe({
        next: (v) => this.zone.run(() => subscriber.next(v)),
        error: (e) => this.zone.run(() => subscriber.error(e)),
        complete: () => this.zone.run(() => subscriber.complete()),
      });
      return () => sub.unsubscribe();
    });
  }
}

/** Convenience proxy: `rf.codeResources.getAllCodes()` like the legacy injectable. */
export function resourceProxy(factory: ResourceFactory): Record<string, Resource> {
  return new Proxy({} as Record<string, Resource>, { get: (_t, name: string) => factory.resource(name) });
}
