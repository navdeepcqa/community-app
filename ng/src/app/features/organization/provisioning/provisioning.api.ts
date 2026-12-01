import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** `provisioningcriteria` resource: /provisioningcriteria/:criteriaId. */
@Injectable()
export class ProvisioningApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/provisioningcriteria';
  getAll(): Observable<any[]> {
    return this.http.get<any[]>(this.base);
  }
  get(id: number | string, template = false): Observable<any> {
    return this.http.get(`${this.base}/${id}`, { params: template ? new HttpParams().set('template', 'true') : undefined });
  }
  template(): Observable<any> {
    return this.http.get(`${this.base}/template`);
  }
  create(body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body);
  }
  update(id: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${this.base}/${id}`, body);
  }
  delete(id: number | string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}

