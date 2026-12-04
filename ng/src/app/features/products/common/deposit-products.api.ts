import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CommandResult, Id, apiUrl, seg } from './product-http';
import { InterestChart } from '../interest-chart/deposit-chart';

/** `fixeddepositproducts` or `recurringdepositproducts`. */
export type DepositKind = 'fixeddepositproducts' | 'recurringdepositproducts';

/**
 * `fixedDepositProductResource` / `recurringDepositProductResource` (`/<kind>/:productId/:resourceType`) and
 * `interestRateChartResource` (`/interestratecharts/:chartId/:resourceType`).
 */
@Injectable({ providedIn: 'root' })
export class DepositProductsApi {
  private readonly http = inject(HttpClient);

  getAll<T>(kind: DepositKind): Observable<T[]> {
    return this.http.get<T[]>(apiUrl('/' + kind));
  }

  get<T>(kind: DepositKind, id: Id, template = false): Observable<T> {
    return this.http.get<T>(apiUrl('/' + kind + seg(id), template ? { template: 'true' } : {}));
  }

  template<T>(kind: DepositKind): Observable<T> {
    return this.http.get<T>(apiUrl('/' + kind + '/template'));
  }

  create(kind: DepositKind, body: object): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiUrl('/' + kind), body);
  }

  update(kind: DepositKind, id: Id, body: object): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiUrl('/' + kind + seg(id)), body);
  }

  charts(productId: Id): Observable<InterestChart[]> {
    return this.http.get<InterestChart[]>(apiUrl('/interestratecharts', { productId }));
  }

  chart(chartId: Id, productId: Id): Observable<InterestChart> {
    return this.http.get<InterestChart>(apiUrl('/interestratecharts' + seg(chartId), { productId, template: true, associations: 'chartSlabs' }));
  }

  chartTemplate(): Observable<InterestChart> {
    return this.http.get<InterestChart>(apiUrl('/interestratecharts/template'));
  }
}

/** The deposit product kind behind the `productType` route parameter of the chart screens. */
export function depositKind(productType: string | null): DepositKind | null {
  if (productType === 'fixeddepositproduct') return 'fixeddepositproducts';
  if (productType === 'recurringdepositproduct') return 'recurringdepositproducts';
  return null;
}
