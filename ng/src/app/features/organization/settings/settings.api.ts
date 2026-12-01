import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface PaymentType {
  id: number;
  name: string;
  description?: string;
  isCashPayment?: boolean;
  position?: number | string;
}

export interface WorkingDays {
  recurrence: string;
  repaymentRescheduleType: { id: number; code: string; value: string };
  repaymentRescheduleOptions: { id: number; code: string; value: string }[];
  extendTermForDailyRepayments: boolean;
}

export interface PasswordPolicy {
  id: number;
  key: string;
  description?: string;
  active: boolean;
}

export interface Currency {
  code: string;
  name: string;
  displayLabel?: string;
  [k: string]: unknown;
}

export interface Fund {
  id: number;
  name: string;
}

const V = API_VERSION_PATH;

/**
 * paymentTypeResource, workingDaysResource, passwordPrefTemplateResource / passwordPrefResource,
 * currencyConfigResource and fundsResource in ResourceFactoryProvider.js.
 */
@Injectable()
export class SettingsApi {
  private readonly http = inject(HttpClient);

  paymentTypes(): Observable<PaymentType[]> {
    return this.http.get<PaymentType[]>(`${V}/paymenttypes`);
  }
  paymentType(id: number | string): Observable<PaymentType> {
    return this.http.get<PaymentType>(`${V}/paymenttypes/${id}`);
  }
  createPaymentType(body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(`${V}/paymenttypes`, body);
  }
  updatePaymentType(id: number | string, body: Record<string, unknown>): Observable<{ resourceId: number }> {
    return this.http.put<{ resourceId: number }>(`${V}/paymenttypes/${id}`, body);
  }
  /** `delete({paymentTypeId}, {})`: no body on DELETE in $resource. */
  deletePaymentType(id: number | string): Observable<unknown> {
    return this.http.delete(`${V}/paymenttypes/${id}`);
  }

  workingDays(): Observable<WorkingDays> {
    return this.http.get<WorkingDays>(`${V}/workingdays`);
  }
  updateWorkingDays(body: Record<string, unknown>): Observable<unknown> {
    return this.http.put(`${V}/workingdays`, body);
  }

  passwordPolicies(): Observable<PasswordPolicy[]> {
    return this.http.get<PasswordPolicy[]>(`${V}/passwordpreferences/template`);
  }
  updatePasswordPreference(body: Record<string, unknown>): Observable<unknown> {
    return this.http.put(`${V}/passwordpreferences`, body);
  }

  currencies(): Observable<{ selectedCurrencyOptions: Currency[]; currencyOptions: Currency[] }> {
    return this.http.get<{ selectedCurrencyOptions: Currency[]; currencyOptions: Currency[] }>(`${V}/currencies`);
  }
  /** `currencyConfigResource.get({fields: 'selectedCurrencyOptions'})`. */
  currenciesSelected(): Observable<{ selectedCurrencyOptions: Currency[] }> {
    return this.http.get<{ selectedCurrencyOptions: Currency[] }>(`${V}/currencies`, { params: { fields: 'selectedCurrencyOptions' } });
  }
  updateCurrencies(body: { currencies: string[] }): Observable<unknown> {
    return this.http.put(`${V}/currencies`, body);
  }

  funds(): Observable<Fund[]> {
    return this.http.get<Fund[]>(`${V}/funds`);
  }
  createFund(name: string): Observable<unknown> {
    return this.http.post(`${V}/funds`, { name });
  }
  updateFund(id: number, name: string): Observable<unknown> {
    return this.http.put(`${V}/funds/${id}`, { name });
  }
}
