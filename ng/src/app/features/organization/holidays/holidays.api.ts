import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface Holiday {
  id: number;
  name: string;
  description?: string;
  fromDate?: number[];
  toDate?: number[];
  repaymentsRescheduledTo?: number[] | null;
  reschedulingType?: number;
  status?: { id: number; code: string; value: string };
}

export interface ReschedulingRule {
  id: number;
  code?: string;
  value: string;
}

/** `holResource`, `holValueResource` and `holidayTemplateResource` in ResourceFactoryProvider.js. */
@Injectable()
export class HolidaysApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/holidays';

  /** GET /holidays[?officeId=] ($resource drops the parameter when it is undefined/null). */
  getAll(officeId: number | null | undefined): Observable<Holiday[]> {
    const params = officeId === null || officeId === undefined ? undefined : new HttpParams().set('officeId', officeId);
    return this.http.get<Holiday[]>(this.base, { params });
  }

  /** ViewHolController passes `officeId: 1` as well (a non-path parameter, so it goes in the query string). */
  get(id: number | string, officeId?: number): Observable<Holiday> {
    const params = officeId === undefined ? undefined : new HttpParams().set('officeId', officeId);
    return this.http.get<Holiday>(`${this.base}/${id}`, { params });
  }

  template(): Observable<ReschedulingRule[]> {
    return this.http.get<ReschedulingRule[]>(`${this.base}/template`);
  }

  create(body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body);
  }

  update(id: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${this.base}/${id}`, body);
  }

  activate(id: number | string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}`, {}, { params: new HttpParams().set('command', 'Activate') });
  }

  /** `holValueResource.delete({holId}, {})`: DELETE has no body in $resource, so the `{}` is not sent. */
  delete(id: number | string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
