import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, seg } from '../common/product-http';
import { CommandResult, apiPath } from '../../../core/api-url';

export interface Rate {
  id: number;
  name?: string;
  percentage?: number;
  productApply?: string;
  active?: boolean;
  createdBy?: string;
  createdOn?: number[];
}

export interface RateForm {
  id?: number;
  name?: string;
  percentage?: number | string;
  productApply?: string;
  active?: boolean;
  locale?: string;
}

/** `rateResource` (`/rates/:rateId`). */
@Injectable({ providedIn: 'root' })
export class RatesApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Rate[]> {
    return this.http.get<Rate[]>(apiPath('/rates'));
  }

  get(id: Id): Observable<Rate> {
    return this.http.get<Rate>(apiPath('/rates' + seg(id)));
  }

  create(body: RateForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/rates'), body);
  }

  update(id: Id, body: RateForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/rates' + seg(id)), body);
  }
}
