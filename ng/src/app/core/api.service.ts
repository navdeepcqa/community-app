import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from './api-config';
import { LEGACY_QUERY_CODEC } from './api-url';

type Params = Record<string, string | number | boolean | undefined | null>;

function toParams(params?: Params): HttpParams | undefined {
  if (!params) {
    return undefined;
  }
  let p = new HttpParams({ encoder: LEGACY_QUERY_CODEC });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      p = p.set(k, String(v));
    }
  }
  return p;
}

/**
 * Thin HttpClient wrapper for `/fineract-provider/api/v1/<path>` (the legacy ResourceFactory resources). Undefined/null
 * parameters are dropped, like `$resource` does.
 */
@Injectable()
export class ApiService {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params?: Params): Observable<T> {
    return this.http.get<T>(`${API_VERSION_PATH}/${path}`, { params: toParams(params) });
  }

  post<T>(path: string, body: unknown, params?: Params): Observable<T> {
    return this.http.post<T>(`${API_VERSION_PATH}/${path}`, body, { params: toParams(params) });
  }

  put<T>(path: string, body: unknown, params?: Params): Observable<T> {
    return this.http.put<T>(`${API_VERSION_PATH}/${path}`, body, { params: toParams(params) });
  }

  delete<T>(path: string, params?: Params): Observable<T> {
    return this.http.delete<T>(`${API_VERSION_PATH}/${path}`, { params: toParams(params) });
  }
}
