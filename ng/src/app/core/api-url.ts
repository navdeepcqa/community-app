import { HttpParameterCodec } from '@angular/common/http';
import { Observable, Observer, Subscription } from 'rxjs';
import { API_VERSION_PATH } from './api-config';

/**
 * Request URLs and bodies with the original app's wire format (AngularJS `$resource` + `$http`), so the typed API
 * services of every module send byte-identical requests:
 * - path segments encoded like `encodeUriSegment`, `:param` placeholders substituted or dropped with their slash,
 *   `@field` parameter defaults read from the request body, trailing slashes removed;
 * - query strings serialised like `$httpParamSerializer`: keys sorted, `null`/`undefined`/functions left out, arrays
 *   repeated, objects as JSON, dates as ISO strings, AngularJS percent-encoding (`,` `:` `@` `$` `;` kept, space `+`);
 * - bodies serialised like `angular.toJson` (keys starting with `$$` left out).
 */

export type QueryValue = string | number | boolean | Date | object | null | undefined | readonly unknown[];
export type QueryParams = Readonly<Record<string, unknown>>;
export type PathSegment = string | number | null | undefined;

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

/**
 * `HttpParams` codec with the AngularJS query encoding (space as `+`, `,` `:` `@` `$` `;` kept), for screens that
 * build `HttpParams` themselves; Angular's default codec sends spaces as `%20`.
 */
export const LEGACY_QUERY_CODEC: HttpParameterCodec = {
  encodeKey: (key) => encodeUriQuery(key),
  encodeValue: (value) => encodeUriQuery(value),
  decodeKey: (key) => decodeURIComponent(key.replace(/\+/g, ' ')),
  decodeValue: (value) => decodeURIComponent(value.replace(/\+/g, ' ')),
};

/** AngularJS `encodeUriSegment`. */
export function encodeUriSegment(val: string): string {
  return encodeUriQuery(val, true).replace(/%26/gi, '&').replace(/%3D/gi, '=').replace(/%2B/gi, '+');
}

function serializeValue(v: unknown): string {
  if (v !== null && typeof v === 'object') {
    return v instanceof Date ? v.toISOString() : JSON.stringify(v);
  }
  return String(v);
}

/** `$httpParamSerializer`: sorted keys; null, undefined and functions skipped; arrays repeated. */
export function serializeQuery(params: QueryParams | null | undefined): string {
  if (!params) {
    return '';
  }
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined || typeof value === 'function') {
      continue;
    }
    const values: readonly unknown[] = Array.isArray(value) ? value : [value];
    for (const v of values) {
      parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(v)));
    }
  }
  return parts.join('&');
}

/** `path` plus `?query` when the query is not empty. */
export function withQuery(path: string, params?: QueryParams | null): string {
  const qs = serializeQuery(params);
  return path + (qs ? '?' + qs : '');
}

/** `/fineract-provider/api/v1<path>?<query>` for a path written out (`/loanproducts/3`). */
export function apiPath(path: string, query?: QueryParams | null): string {
  return withQuery(API_VERSION_PATH + path, query);
}

/** `/fineract-provider/api/v1/<segments>?<query>`: empty segments dropped, each segment encoded like `$resource`. */
export function apiUrl(segments: readonly PathSegment[], query?: QueryParams | null): string {
  const path = segments
    .filter((s) => s !== undefined && s !== null && s !== '')
    .map((s) => encodeUriSegment(String(s)))
    .join('/');
  return withQuery(API_VERSION_PATH + (path ? '/' + path : ''), query);
}

function lookupDottedPath(obj: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((o, key) => (o !== null && o !== undefined ? (o as Record<string, unknown>)[key] : undefined), obj);
}

/**
 * The final URL of a `$resource` call: `template` (e.g. `/fineract-provider/api/v1/loans/:loanId/:resourceType`), the
 * resource's parameter defaults (`{loanId: '@loanId'}` reads the body), the call's parameters, and the request body.
 */
export function resourceUrl(template: string, params: QueryParams = {}, defaults: QueryParams = {}, body?: unknown): string {
  const all: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(defaults)) {
    all[key] = typeof value === 'string' && value.charAt(0) === '@' ? lookupDottedPath(body, value.slice(1)) : value;
  }
  Object.assign(all, params);

  const urlParams: Record<string, boolean> = {};
  for (const param of template.split(/\W/)) {
    if (param && !/^\d+$/.test(param) && new RegExp('(^|[^\\\\]):' + param + '(\\W|$)').test(template)) {
      urlParams[param] = new RegExp('\\?.*=:' + param + '(?:\\W|$)').test(template);
    }
  }
  let url = template;
  for (const [urlParam, isQueryParamValue] of Object.entries(urlParams)) {
    const val = Object.prototype.hasOwnProperty.call(all, urlParam) ? all[urlParam] : undefined;
    if (val !== undefined && val !== null) {
      const encoded = isQueryParamValue ? encodeUriQuery(String(val), true) : encodeUriSegment(String(val));
      url = url.replace(new RegExp(':' + urlParam + '(\\W|$)', 'g'), (_m, p1: string) => encoded + p1);
    } else {
      url = url.replace(new RegExp('(/?):' + urlParam + '(\\W|$)', 'g'), (_m, leading: string, tail: string) =>
        tail.charAt(0) === '/' ? tail : leading + tail,
      );
    }
  }
  url = url.replace(/\/+$/, '') || '/';
  url = url.replace(/\/\.(?=\w+($|\?))/, '.').replace(/\/\\\./, '/.');
  const query: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(all)) {
    if (!(key in urlParams)) {
      query[key] = value;
    }
  }
  const qs = serializeQuery(query);
  return qs ? url + (url.indexOf('?') >= 0 ? '&' : '?') + qs : url;
}

/** `angular.toJson` on a request body (keys starting with `$$` are left out). */
export function toJsonBody(data: unknown): unknown {
  if (data === undefined || data === null || typeof data !== 'object') {
    return data;
  }
  return JSON.parse(JSON.stringify(data, (key, v) => (key.startsWith('$$') ? undefined : v)));
}

/**
 * An Observable whose subscribers without an error callback do not raise an unhandled error, like a `$resource` call
 * without an error callback: the failure is already shown by the API interceptor (`<mifos-api-validate>`).
 */
export class QuietObservable<T> extends Observable<T> {
  static from<T>(source: Observable<T>): QuietObservable<T> {
    return new QuietObservable<T>((subscriber) => source.subscribe(subscriber));
  }

  override subscribe(observerOrNext?: Partial<Observer<T>> | ((value: T) => void) | null): Subscription {
    if (typeof observerOrNext === 'function' || observerOrNext === undefined || observerOrNext === null) {
      return super.subscribe({ next: observerOrNext ?? undefined, error: () => undefined });
    }
    if (!observerOrNext.error) {
      return super.subscribe({ ...observerOrNext, error: () => undefined });
    }
    return super.subscribe(observerOrNext);
  }
}

/** Fineract's answer to a write command. */
export interface CommandResult {
  resourceId?: number;
  resourceIdentifier?: string;
  commandId?: number;
  officeId?: number;
  clientId?: number;
  groupId?: number;
  loanId?: number;
  savingsId?: number;
  productId?: number;
  changes?: Record<string, unknown>;
}
