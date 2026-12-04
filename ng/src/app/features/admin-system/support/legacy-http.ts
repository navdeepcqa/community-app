import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Observer, Subscription } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

/**
 * HTTP access for the Admin & System screens, sending exactly the requests the original app sent.
 *
 * The original screens used AngularJS `$resource`; this helper reproduces its wire format so existing tests and
 * server logs see no difference:
 * - path segments are encoded like AngularJS `encodeUriSegment`, empty segments are dropped and the trailing slash is
 *   stripped (`/CreditBureauConfiguration/` → `/CreditBureauConfiguration`);
 * - the query string is serialised like `$httpParamSerializer`: keys sorted, `null`/`undefined` left out, objects as
 *   JSON, AngularJS percent-encoding (`,` `:` `@` `$` `;` kept, space as `+`);
 * - bodies are serialised like `angular.toJson` (keys starting with `$$` are left out).
 *
 * Failed requests are already reported to the user by `apiInterceptor` (`<mifos-api-validate>`), exactly like the
 * legacy `$resource` calls without an error callback, so subscribing without an error handler does not raise an
 * unhandled error (see {@link QuietObservable}).
 */

export type QueryValue = string | number | boolean | object | null | undefined;
export type Query = Record<string, QueryValue>;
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

/** AngularJS `encodeUriSegment`. */
export function encodeUriSegment(val: string): string {
  return encodeUriQuery(val, true).replace(/%26/gi, '&').replace(/%3D/gi, '=').replace(/%2B/gi, '+');
}

function serializeValue(v: QueryValue): string {
  if (v !== null && typeof v === 'object') {
    return v instanceof Date ? v.toISOString() : JSON.stringify(v);
  }
  return String(v);
}

/** `$httpParamSerializer`: sorted keys, null/undefined skipped, arrays repeated. */
export function serializeQuery(params: Query | null | undefined): string {
  if (!params) {
    return '';
  }
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined) {
      continue;
    }
    const values = Array.isArray(value) ? (value as QueryValue[]) : [value];
    for (const v of values) {
      parts.push(encodeUriQuery(key) + '=' + encodeUriQuery(serializeValue(v)));
    }
  }
  return parts.join('&');
}

/** `/fineract-provider/api/v1/<segments>`: empty segments dropped, each segment encoded like `$resource`. */
export function apiUrl(segments: PathSegment[], query?: Query | null): string {
  const path = segments
    .filter((s) => s !== undefined && s !== null && s !== '')
    .map((s) => encodeUriSegment(String(s)))
    .join('/');
  const qs = serializeQuery(query);
  return API_VERSION_PATH + (path ? '/' + path : '') + (qs ? '?' + qs : '');
}

/** `angular.toJson` on a request body. */
export function toJsonBody(data: unknown): unknown {
  if (data === undefined || data === null || typeof data !== 'object') {
    return data;
  }
  return JSON.parse(JSON.stringify(data, (key, v) => (key.startsWith('$$') ? undefined : v)));
}

/**
 * An Observable whose subscribers without an error handler ignore errors (they were already shown by the API
 * interceptor), like a `$resource` call without an error callback.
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

@Injectable({ providedIn: 'root' })
export class LegacyHttp {
  private readonly http = inject(HttpClient);

  get<T>(path: PathSegment[], query?: Query | null): QuietObservable<T> {
    return QuietObservable.from(this.http.get<T>(apiUrl(path, query)));
  }

  post<T>(path: PathSegment[], body: unknown, query?: Query | null): QuietObservable<T> {
    return QuietObservable.from(this.http.post<T>(apiUrl(path, query), toJsonBody(body) ?? null));
  }

  put<T>(path: PathSegment[], body: unknown, query?: Query | null): QuietObservable<T> {
    return QuietObservable.from(this.http.put<T>(apiUrl(path, query), toJsonBody(body) ?? null));
  }

  delete<T>(path: PathSegment[], query?: Query | null): QuietObservable<T> {
    return QuietObservable.from(this.http.delete<T>(apiUrl(path, query)));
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
  changes?: Record<string, unknown>;
}
