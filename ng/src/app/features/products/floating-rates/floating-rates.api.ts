import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiDate, Id, seg } from '../common/product-http';
import { CommandResult, apiPath } from '../../../core/api-url';

export interface RatePeriod {
  id?: number;
  fromDate?: ApiDate | Date | string;
  interestRate?: number | string;
  isDifferentialToBaseLendingRate?: boolean;
  isActive?: boolean;
  createdBy?: string;
  createdOn?: number[];
  modifiedBy?: string;
  modifiedOn?: number[];
  locale?: string;
  dateFormat?: string;
}

export interface FloatingRate {
  id: number;
  name?: string;
  isBaseLendingRate?: boolean;
  isActive?: boolean;
  createdBy?: string;
  createdOn?: number[];
  ratePeriods?: RatePeriod[];
}

export interface FloatingRateForm {
  name?: string;
  isBaseLendingRate?: boolean;
  isActive?: boolean;
  ratePeriods: RatePeriod[];
}

/** `floatingrates` (`/floatingrates/:floatingRateId`). */
@Injectable({ providedIn: 'root' })
export class FloatingRatesApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<FloatingRate[]> {
    return this.http.get<FloatingRate[]>(apiPath('/floatingrates'));
  }

  get(id: Id): Observable<FloatingRate> {
    return this.http.get<FloatingRate>(apiPath('/floatingrates' + seg(id)));
  }

  create(body: FloatingRateForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/floatingrates'), body);
  }

  update(id: Id, body: FloatingRateForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/floatingrates' + seg(id)), body);
  }
}
