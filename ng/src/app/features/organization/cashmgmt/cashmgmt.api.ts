import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface Teller {
  id: number;
  name: string;
  officeId?: number;
  officeName?: string;
  description?: string;
  startDate?: number[];
  endDate?: number[];
  status?: string;
}

export interface Cashier {
  id: number;
  tellerId?: number;
  tellerName?: string;
  officeId?: number;
  officeName?: string;
  staffId?: number;
  staffName?: string;
  description?: string;
  startDate?: number[];
  endDate?: number[];
  isFullDay?: boolean;
  startTime?: string;
  endTime?: string;
}

const T = API_VERSION_PATH + '/tellers';

/**
 * tellerResource, tellerCashierResource, tellerCashierTemplateResource, tellerCashierSummaryAndTxnsResource,
 * tellerCashierTxnsAllocateResource, tellerCashierTxnsSettleResource and cashierTxnTemplateResource
 * in ResourceFactoryProvider.js.
 */
@Injectable()
export class CashMgmtApi {
  private readonly http = inject(HttpClient);

  tellers(): Observable<Teller[]> {
    return this.http.get<Teller[]>(T);
  }
  teller(id: number | string, template = false): Observable<Teller> {
    return this.http.get<Teller>(`${T}/${id}`, { params: template ? new HttpParams().set('template', 'true') : undefined });
  }
  createTeller(body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(T, body);
  }
  updateTeller(id: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${T}/${id}`, body);
  }
  deleteTeller(id: number | string): Observable<unknown> {
    return this.http.delete(`${T}/${id}`);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cashiers(tellerId: number | string): Observable<any> {
    return this.http.get(`${T}/${tellerId}/cashiers`);
  }
  cashier(tellerId: number | string, cashierId: number | string): Observable<Cashier> {
    return this.http.get<Cashier>(`${T}/${tellerId}/cashiers/${cashierId}`);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cashierTemplate(tellerId: number | string): Observable<any> {
    return this.http.get(`${T}/${tellerId}/cashiers/template`);
  }
  createCashier(tellerId: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(`${T}/${tellerId}/cashiers`, body);
  }
  updateCashier(tellerId: number | string, cashierId: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${T}/${tellerId}/cashiers/${cashierId}`, body);
  }
  deleteCashier(tellerId: number | string, cashierId: number | string): Observable<unknown> {
    return this.http.delete(`${T}/${tellerId}/cashiers/${cashierId}`);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  summaryAndTransactions(tellerId: number | string, cashierId: number | string, params: Record<string, string | number>): Observable<any> {
    let p = new HttpParams();
    // AngularJS $http serialises query parameters in alphabetical key order.
    for (const [k, v] of Object.entries(params).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
      p = p.set(k, v);
    }
    return this.http.get(`${T}/${tellerId}/cashiers/${cashierId}/summaryandtransactions`, { params: p });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  txnTemplate(tellerId: number | string, cashierId: number | string): Observable<any> {
    return this.http.get(`${T}/${tellerId}/cashiers/${cashierId}/transactions/template`);
  }
  allocate(tellerId: number | string, cashierId: number | string, body: Record<string, unknown>): Observable<unknown> {
    return this.http.post(`${T}/${tellerId}/cashiers/${cashierId}/allocate`, body, {
      params: new HttpParams().set('command', 'allocate'),
    });
  }
  settle(tellerId: number | string, cashierId: number | string, body: Record<string, unknown>): Observable<unknown> {
    return this.http.post(`${T}/${tellerId}/cashiers/${cashierId}/settle`, body, {
      params: new HttpParams().set('command', 'settle'),
    });
  }
}
