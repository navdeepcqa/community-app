import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CurrencyOption, Id, seg } from '../common/product-http';
import { CommandResult, apiPath } from '../../../core/api-url';

export interface Collateral {
  id: number;
  name?: string;
  quality?: string;
  basePrice?: number;
  unitType?: string;
  pctToBase?: number;
  currency?: string;
}

export interface CollateralForm {
  name?: string;
  unitType?: string;
  basePrice?: number | string;
  quality?: string;
  type?: string;
  pctToBase?: number | string;
  currency?: string;
  locale?: string;
}

/** `collateralResource` (`/collateral-management/:collateralId`) and `collateralTemplateResource`. */
@Injectable({ providedIn: 'root' })
export class CollateralsApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Collateral[]> {
    return this.http.get<Collateral[]>(apiPath('/collateral-management'));
  }

  get(id: Id): Observable<Collateral> {
    return this.http.get<Collateral>(apiPath('/collateral-management' + seg(id)));
  }

  currencies(): Observable<CurrencyOption[]> {
    return this.http.get<CurrencyOption[]>(apiPath('/collateral-management/template'));
  }

  create(body: CollateralForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/collateral-management'), body);
  }

  update(id: Id, body: CollateralForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/collateral-management' + seg(id)), body);
  }

  delete(id: Id): Observable<CommandResult> {
    return this.http.delete<CommandResult>(apiPath('/collateral-management' + seg(id)));
  }
}
