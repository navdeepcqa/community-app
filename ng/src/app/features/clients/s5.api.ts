import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';
import { LEGACY_QUERY_CODEC } from '../../core/api-url';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Query parameters as the legacy `$resource` sends them: undefined/null values are left out. */
export type Query = Record<string, string | number | boolean | null | undefined>;

/** `$http`'s param serializer: keys in alphabetical order, null/undefined dropped. */
export function toParams(query: Query = {}): HttpParams {
  let params = new HttpParams({ encoder: LEGACY_QUERY_CODEC });
  for (const [key, value] of Object.entries(query).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (value === undefined || value === null) {
      continue;
    }
    params = params.set(key, String(value));
  }
  return params;
}

/**
 * The Fineract resources used by slice S5 (Clients, Groups, Centers). Each method maps one-to-one to the
 * `resourceFactory.<resource>.<action>` call the legacy controller made (ResourceFactoryProvider.js), so the method,
 * path, query string and body are the same as on the baseline. Path segments the legacy `$resource` left empty are
 * dropped the same way (`/clients/:clientId/:anotherresource` → `/clients`).
 */
@Injectable()
export class S5Api {
  private readonly http = inject(HttpClient);

  private url(...segments: (string | number | null | undefined)[]): string {
    const parts = segments.filter((s) => s !== undefined && s !== null && s !== '').map(String);
    return API_VERSION_PATH + '/' + parts.join('/');
  }

  get<T = any>(path: (string | number | null | undefined)[], query?: Query): Observable<T> {
    return this.http.get<T>(this.url(...path), { params: toParams(query) });
  }

  post<T = any>(path: (string | number | null | undefined)[], body: unknown, query?: Query): Observable<T> {
    return this.http.post<T>(this.url(...path), body ?? {}, { params: toParams(query) });
  }

  put<T = any>(path: (string | number | null | undefined)[], body: unknown, query?: Query): Observable<T> {
    return this.http.put<T>(this.url(...path), body ?? {}, { params: toParams(query) });
  }

  delete<T = any>(path: (string | number | null | undefined)[], query?: Query): Observable<T> {
    return this.http.delete<T>(this.url(...path), { params: toParams(query) });
  }

  /** Multipart upload, as the legacy `Upload.upload({url, data: {...}, file})` (ng-file-upload) sends it. */
  upload<T = any>(path: (string | number | null | undefined)[], fields: Record<string, unknown>, fileField = 'file'): Observable<T> {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) {
        continue;
      }
      if (value instanceof Blob) {
        form.append(key === fileField ? 'file' : key, value, (value as File).name ?? 'blob');
      } else {
        form.append(key, String(value));
      }
    }
    return this.http.post<T>(this.url(...path), form);
  }

  /** Raw text (`$http.get(url)` for images stored as data URLs). */
  text(path: (string | number | null | undefined)[], query?: Query): Observable<string> {
    return this.http.get(this.url(...path), { params: toParams(query), responseType: 'text' });
  }

  /** The API URL for a path, e.g. document download links built in the templates. */
  href(...segments: (string | number | null | undefined)[]): string {
    return this.url(...segments);
  }
}
