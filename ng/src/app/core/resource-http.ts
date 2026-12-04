import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_VERSION_PATH } from './api-config';
import { PathSegment, QueryParams, QuietObservable, apiUrl, resourceUrl, toJsonBody } from './api-url';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** A Fineract resource: path template below `/fineract-provider/api/v1` plus its `$resource` parameter defaults. */
export interface ResourceSpec {
  readonly path: string;
  readonly defaults?: QueryParams;
}

/**
 * HttpClient calls for a `$resource`-style {@link ResourceSpec} (template + parameter defaults), with the original
 * app's URL rules (see api-url.ts). Subscribers without an error callback ignore failures (already shown by the API
 * interceptor).
 */
@Injectable({ providedIn: 'root' })
export class ResourceHttp {
  private readonly http = inject(HttpClient);

  /**
   * `resource.action(params, body)`. `actionParams` are the action's own parameter defaults (e.g. `{command: 'approve'}`);
   * the call's `params` win over them, like `$resource`.
   */
  call<T>(method: HttpMethod, spec: ResourceSpec, params: QueryParams = {}, body?: unknown, actionParams: QueryParams = {}): QuietObservable<T> {
    const hasBody = method === 'POST' || method === 'PUT';
    const url = resourceUrl(API_VERSION_PATH + spec.path, params, { ...spec.defaults, ...actionParams }, body);
    return QuietObservable.from(this.http.request<T>(method, url, { body: hasBody && body !== undefined ? body : null }));
  }

  get<T>(spec: ResourceSpec, params?: QueryParams, actionParams?: QueryParams): QuietObservable<T> {
    return this.call<T>('GET', spec, params, undefined, actionParams);
  }

  post<T>(spec: ResourceSpec, params: QueryParams, body: unknown, actionParams?: QueryParams): QuietObservable<T> {
    return this.call<T>('POST', spec, params, body, actionParams);
  }

  put<T>(spec: ResourceSpec, params: QueryParams, body: unknown, actionParams?: QueryParams): QuietObservable<T> {
    return this.call<T>('PUT', spec, params, body, actionParams);
  }

  delete<T>(spec: ResourceSpec, params: QueryParams, body?: unknown, actionParams?: QueryParams): QuietObservable<T> {
    return this.call<T>('DELETE', spec, params, body, actionParams);
  }
}

/**
 * HttpClient calls addressed by path segments below `/fineract-provider/api/v1` (`['codes', id, 'codevalues']`), with
 * the original app's URL and body rules (see api-url.ts). Subscribers without an error callback ignore failures.
 */
@Injectable({ providedIn: 'root' })
export class ApiHttp {
  private readonly http = inject(HttpClient);

  /** GET `/fineract-provider/api/v1/<segments>?<query>`. */
  get<T>(path: readonly PathSegment[], query?: QueryParams | null): QuietObservable<T> {
    return QuietObservable.from(this.http.get<T>(apiUrl(path, query)));
  }

  /** POST with an `angular.toJson` body. */
  post<T>(path: readonly PathSegment[], body: unknown, query?: QueryParams | null): QuietObservable<T> {
    return QuietObservable.from(this.http.post<T>(apiUrl(path, query), toJsonBody(body) ?? null));
  }

  /** PUT with an `angular.toJson` body. */
  put<T>(path: readonly PathSegment[], body: unknown, query?: QueryParams | null): QuietObservable<T> {
    return QuietObservable.from(this.http.put<T>(apiUrl(path, query), toJsonBody(body) ?? null));
  }

  delete<T>(path: readonly PathSegment[], query?: QueryParams | null): QuietObservable<T> {
    return QuietObservable.from(this.http.delete<T>(apiUrl(path, query)));
  }
}
