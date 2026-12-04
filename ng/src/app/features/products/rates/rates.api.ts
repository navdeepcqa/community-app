import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CommandResult, apiUrl, Id, seg } from '../common/product-http';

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
    return this.http.get<Rate[]>(apiUrl('/rates'));
  }

  get(id: Id): Observable<Rate> {
    return this.http.get<Rate>(apiUrl('/rates' + seg(id)));
  }

  create(body: RateForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiUrl('/rates'), body);
  }

  update(id: Id, body: RateForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiUrl('/rates' + seg(id)), body);
  }
}
