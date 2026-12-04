import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CurrencyOption, EnumOption, Id, NamedOption, seg } from '../common/product-http';
import { CommandResult, apiPath } from '../../../core/api-url';

export interface IncomeOrLiabilityAccountOptions {
  incomeAccountOptions?: NamedOption[];
  liabilityAccountOptions?: NamedOption[];
}

/** `GET /charges/template` and the template part of `GET /charges/:id?template=true`. */
export interface ChargeTemplate {
  currencyOptions?: CurrencyOption[];
  chargeAppliesToOptions?: EnumOption[];
  chargeTimeTypeOptions?: EnumOption[];
  chargeCalculationTypeOptions?: EnumOption[];
  chargePaymetModeOptions?: EnumOption[];
  feeFrequencyOptions?: EnumOption[];
  loanChargeCalculationTypeOptions?: EnumOption[];
  loanChargeTimeTypeOptions?: EnumOption[];
  savingsChargeCalculationTypeOptions?: EnumOption[];
  savingsChargeTimeTypeOptions?: EnumOption[];
  clientChargeCalculationTypeOptions?: EnumOption[];
  clientChargeTimeTypeOptions?: EnumOption[];
  shareChargeCalculationTypeOptions?: EnumOption[];
  shareChargeTimeTypeOptions?: EnumOption[];
  incomeOrLiabilityAccountOptions?: IncomeOrLiabilityAccountOptions;
  assetAccountOptions?: NamedOption[];
  expenseAccountOptions?: NamedOption[];
  taxGroupOptions?: NamedOption[];
  accountMappingForChargeConfig?: string;
}

export interface Charge extends ChargeTemplate {
  id: number;
  name?: string;
  active?: boolean;
  penalty?: boolean;
  freeWithdrawal?: boolean;
  isPaymentType?: boolean;
  freeWithdrawalChargeFrequency?: number;
  restartFrequency?: number;
  restartFrequencyEnum?: number;
  currency?: CurrencyOption;
  amount?: number;
  chargeTimeType?: EnumOption;
  chargeAppliesTo?: EnumOption;
  chargeCalculationType?: EnumOption;
  chargePaymentMode?: EnumOption;
  feeOnMonthDay?: number[];
  feeInterval?: number;
  feeFrequency?: EnumOption;
  incomeOrLiabilityAccount?: NamedOption;
  taxGroup?: NamedOption;
  /** The selected payment type (Fineract reuses the option name for it). */
  paymentTypeOptions?: NamedOption;
}

/** Request body of charge create/update (keys as the legacy form). */
export interface ChargeForm {
  name?: string;
  active?: boolean;
  enableFreeWithdrawalCharge?: boolean;
  enablePaymentType?: boolean;
  freeWithdrawalFrequency?: number | string;
  restartCountFrequency?: number | string;
  countFrequencyType?: number;
  penalty?: boolean;
  currencyCode?: string;
  chargeAppliesTo?: number;
  chargeTimeType?: number;
  chargeCalculationType?: number;
  chargePaymentMode?: number;
  amount?: number | string;
  incomeAccountId?: number;
  paymentTypeId?: number;
  taxGroupId?: number;
  feeFrequency?: number | null;
  feeInterval?: number | string | null;
  monthDayFormat?: string;
  feeOnMonthDay?: string;
  locale?: string;
}

export interface PaymentType {
  id: number;
  name?: string;
}

/** The loan product template part the charge forms read (repayment frequency types). */
export interface RepaymentFrequencyTemplate {
  repaymentFrequencyTypeOptions?: EnumOption[];
  paymentTypeOptions?: NamedOption[];
}

/**
 * `chargeResource`, `chargeTemplateResource` and `paymentTypeResource`. `chargeTemplateResource` was declared in
 * ResourceFactoryProvider.js with its action table in the place of the parameter defaults, so `$resource` sent that
 * table as two query parameters; they are sent the same way here so the request stays byte-identical.
 */
@Injectable({ providedIn: 'root' })
export class ChargesApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Charge[]> {
    return this.http.get<Charge[]>(apiPath('/charges'));
  }

  get(id: Id, template = false): Observable<Charge> {
    return this.http.get<Charge>(apiPath('/charges' + seg(id), template ? { template: true } : {}));
  }

  template(): Observable<ChargeTemplate> {
    return this.http.get<ChargeTemplate>(
      apiPath('/charges/template', {
        get: { method: 'GET', params: {}, isArray: true },
        getChargeTemplates: { method: 'GET', params: {} },
      }),
    );
  }

  create(body: ChargeForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/charges'), body);
  }

  update(id: Id, body: ChargeForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/charges' + seg(id)), body);
  }

  delete(id: Id): Observable<CommandResult> {
    return this.http.delete<CommandResult>(apiPath('/charges' + seg(id)));
  }

  paymentTypes(): Observable<PaymentType[]> {
    return this.http.get<PaymentType[]>(apiPath('/paymenttypes'));
  }

  /** `loanProductResource.get({resourceType: 'template'})`: repayment frequency options for the restart frequency. */
  loanProductTemplate(): Observable<RepaymentFrequencyTemplate> {
    return this.http.get<RepaymentFrequencyTemplate>(apiPath('/loanproducts/template'));
  }
}

/** Income/liability/asset/expense accounts a charge can map to, per `accountMappingForChargeConfig`. */
export function accountMappingFor(t: ChargeTemplate): NamedOption[] {
  const income = t.incomeOrLiabilityAccountOptions?.incomeAccountOptions || [];
  const liability = t.incomeOrLiabilityAccountOptions?.liabilityAccountOptions || [];
  const asset = t.assetAccountOptions || [];
  const config = (t.accountMappingForChargeConfig ?? '').toLowerCase();
  let out: NamedOption[] = [];
  if (config.indexOf('asset') > -1) out = out.concat(asset);
  if (config.indexOf('liability') > -1) out = out.concat(liability);
  if (config.indexOf('expense') > -1) out = out.concat(t.expenseAccountOptions as NamedOption[]);
  if (config.indexOf('income') > -1) out = out.concat(income);
  return out;
}

/** Repayment frequency types without "weeks" (index 1), for the free withdrawal restart frequency. */
export function withoutSecondOption(options: EnumOption[] | undefined): EnumOption[] {
  const all = options ?? [];
  return all.slice(0, 1).concat(all.slice(2, all.length));
}

/** `filterChargeCalculations(chargeTimeType)`: calculation types allowed for the chosen charge time. */
export function chargeCalculationFilter(chargeTimeType: number | undefined): (item: EnumOption) => boolean {
  return (item) => {
    // eslint-disable-next-line eqeqeq
    if (chargeTimeType == 12 && (item.id == 3 || item.id == 4)) {
      return false;
    }
    // eslint-disable-next-line eqeqeq
    if (chargeTimeType != 12 && item.id == 5) {
      return false;
    }
    return true;
  };
}
