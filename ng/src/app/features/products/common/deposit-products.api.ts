import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, seg } from './product-http';
import { InterestChart } from '../interest-chart/deposit-chart';
import { CommandResult, apiPath } from '../../../core/api-url';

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
    return this.http.get<T[]>(apiPath('/' + kind));
  }

  get<T>(kind: DepositKind, id: Id, template = false): Observable<T> {
    return this.http.get<T>(apiPath('/' + kind + seg(id), template ? { template: 'true' } : {}));
  }

  template<T>(kind: DepositKind): Observable<T> {
    return this.http.get<T>(apiPath('/' + kind + '/template'));
  }

  create(kind: DepositKind, body: object): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/' + kind), body);
  }

  update(kind: DepositKind, id: Id, body: object): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/' + kind + seg(id)), body);
  }

  charts(productId: Id): Observable<InterestChart[]> {
    return this.http.get<InterestChart[]>(apiPath('/interestratecharts', { productId }));
  }

  chart(chartId: Id, productId: Id): Observable<InterestChart> {
    return this.http.get<InterestChart>(apiPath('/interestratecharts' + seg(chartId), { productId, template: true, associations: 'chartSlabs' }));
  }

  chartTemplate(): Observable<InterestChart> {
    return this.http.get<InterestChart>(apiPath('/interestratecharts/template'));
  }
}

/** The deposit product kind behind the `productType` route parameter of the chart screens. */
export function depositKind(productType: string | null): DepositKind | null {
  if (productType === 'fixeddepositproduct') return 'fixeddepositproducts';
  if (productType === 'recurringdepositproduct') return 'recurringdepositproducts';
  return null;
}
