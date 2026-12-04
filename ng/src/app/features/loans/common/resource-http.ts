import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Observer, Subscription } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';
import { QueryParams, resourceUrl } from './resource-url';

/**
 * An Observable whose subscribers without an error callback do not raise an unhandled error, like `$resource` calls
 * without an error callback: the failure is already shown by the API interceptor (`<mifos-api-validate>`), so the
 * console stays as clean as the baseline's.
 */
export class ApiObservable<T> extends Observable<T> {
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

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** A Fineract resource: path template below `/fineract-provider/api/v1` plus its `$resource` parameter defaults. */
export interface ResourceSpec {
  readonly path: string;
  readonly defaults?: QueryParams;
}

/** HttpClient calls with the legacy `$resource` URL rules (see resource-url.ts). */
@Injectable({ providedIn: 'root' })
export class ResourceHttp {
  private readonly http = inject(HttpClient);

  /**
   * `resource.action(params, body)`. `actionParams` are the action's own parameter defaults (e.g. `{command: 'approve'}`);
   * the call's `params` win over them, like `$resource`.
   */
  call<T>(method: HttpMethod, spec: ResourceSpec, params: QueryParams = {}, body?: unknown, actionParams: QueryParams = {}): ApiObservable<T> {
    const hasBody = method === 'POST' || method === 'PUT';
    const url = resourceUrl(API_VERSION_PATH + spec.path, params, { ...spec.defaults, ...actionParams }, body);
    const http$ = this.http.request<T>(method, url, { body: hasBody && body !== undefined ? body : null });
    return new ApiObservable<T>((subscriber) => http$.subscribe(subscriber));
  }

  get<T>(spec: ResourceSpec, params?: QueryParams, actionParams?: QueryParams): ApiObservable<T> {
    return this.call<T>('GET', spec, params, undefined, actionParams);
  }

  post<T>(spec: ResourceSpec, params: QueryParams, body: unknown, actionParams?: QueryParams): ApiObservable<T> {
    return this.call<T>('POST', spec, params, body, actionParams);
  }

  put<T>(spec: ResourceSpec, params: QueryParams, body: unknown, actionParams?: QueryParams): ApiObservable<T> {
    return this.call<T>('PUT', spec, params, body, actionParams);
  }

  delete<T>(spec: ResourceSpec, params: QueryParams, body?: unknown, actionParams?: QueryParams): ApiObservable<T> {
    return this.call<T>('DELETE', spec, params, body, actionParams);
  }
}
