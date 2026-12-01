import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface Employee {
  id: number;
  firstname?: string;
  lastname?: string;
  displayName?: string;
  officeId?: number;
  officeName?: string;
  isLoanOfficer?: boolean;
  isActive?: boolean;
  mobileNo?: string;
  joiningDate?: number[];
  allowedOffices?: { id: number; name: string }[];
}

/**
 * `employeeResource` in ResourceFactoryProvider.js: `/staff/:staffId` with the default parameter `status=all`, which
 * $resource adds as a query parameter to every call (list, get, save and update alike).
 */
@Injectable()
export class EmployeesApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH + '/staff';
  private readonly params = new HttpParams().set('status', 'all');

  getAll(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.base, { params: this.params });
  }

  get(id: number | string, template = false): Observable<Employee> {
    let params = this.params;
    if (template) {
      params = params.set('template', 'true');
    }
    return this.http.get<Employee>(`${this.base}/${id}`, { params });
  }

  create(body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(this.base, body, { params: this.params });
  }

  update(id: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${this.base}/${id}`, body, { params: this.params });
  }
}
