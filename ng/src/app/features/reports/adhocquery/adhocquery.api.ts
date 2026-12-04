import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface CodeOption {
  id: number;
  code: string;
  value: string;
}

export interface AdHocQuery {
  id: number;
  name?: string;
  query?: string;
  tableName?: string;
  tableFields?: string;
  email?: string;
  isActive?: boolean;
  createdBy?: string;
  /** Frequency id from the API; the screens replace it with the frequency code for display. */
  reportRunFrequency?: number | string;
  reportRunEvery?: number;
  reportRunFrequencies?: CodeOption[];
}

export interface AdHocQueryTemplate {
  reportRunFrequencies?: CodeOption[];
}

/** The body the create/edit forms send (only the fields the user set, like `ng-model` on `formData`). */
export interface AdHocQueryForm {
  name?: string;
  query?: string;
  tableName?: string;
  tableFields?: string;
  email?: string;
  reportRunFrequency?: number | null;
  reportRunEvery?: string | number;
  isActive?: boolean;
}

/** `adHocQueryResource` (`/adhocquery/:adHocId`) and `adHocQueryTemplateResource` (`/adhocquery/template`). */
@Injectable({ providedIn: 'root' })
export class AdHocQueryApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/adhocquery';

  getAll(): Observable<AdHocQuery[]> {
    return this.http.get<AdHocQuery[]>(this.base);
  }

  get(id: string | number, template = false): Observable<AdHocQuery> {
    return this.http.get<AdHocQuery>(`${this.base}/${encodeURIComponent(String(id))}`, template ? { params: { template: 'true' } } : {});
  }

  template(): Observable<AdHocQueryTemplate> {
    return this.http.get<AdHocQueryTemplate>(`${this.base}/template`);
  }

  create(body: AdHocQueryForm): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body);
  }

  update(id: string | number, body: AdHocQueryForm): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${this.base}/${encodeURIComponent(String(id))}`, body);
  }

  delete(id: string | number): Observable<unknown> {
    return this.http.delete(`${this.base}/${encodeURIComponent(String(id))}`);
  }
}
