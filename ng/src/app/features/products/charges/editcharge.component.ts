import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { EnumOption, NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { Charge, ChargeForm, ChargesApi, PaymentType, accountMappingFor, chargeCalculationFilter, withoutSecondOption } from './charges.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/editcharge/:id` (S4-R035), EditChargeController.js: the form is filled from the charge; which lists and fields
 * show depends on what the charge applies to (loan, savings, shares, client).
 */
@Component({
  selector: 'mifos-p-editcharge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editcharge.html',
})
export class EditchargeComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  template: Charge | null = null;
  formData: ChargeForm = {};
  first: { date?: Date | string } = {};
  paymentTypeOptions: PaymentType[] = [];
  filteredItems: EnumOption[] = [];
  chargeTimeTypeOptions: EnumOption[] | undefined;
  accountMappingForCharge: NamedOption[] = [];

  flag = false;
  showPenalty = true;
  showdatefield = false;
  repeatEvery = false;
  showChargePaymentByField: boolean | undefined;
  showFrequencyOptions: boolean | undefined;
  showGLAccount: boolean | undefined;
  showenablefreewithdrawal: boolean | undefined;
  showenablepaymenttype: boolean | undefined;
  showfreewithdrawalfrequency: boolean | undefined;
  showrestartfrequency: boolean | undefined;
  showpaymenttype: boolean | undefined;
  addfeefrequency: boolean | string | undefined;

  ngOnInit(): void {
    this.api.get(this.id(), true).subscribe((data) => this.load(data));
    this.api.loanProductTemplate().subscribe((data) => (this.filteredItems = withoutSecondOption(data.repaymentFrequencyTypeOptions)));
  }

  private load(data: Charge): void {
    this.template = data;
    this.accountMappingForCharge = accountMappingFor(data);
    const appliesTo = data.chargeAppliesTo?.value;
    if (appliesTo === 'Loan') {
      this.chargeTimeTypeOptions = data.loanChargeTimeTypeOptions;
      data.chargeCalculationTypeOptions = data.loanChargeCalculationTypeOptions;
      this.flag = false;
      this.showFrequencyOptions = true;
    } else if (appliesTo === 'Savings') {
      this.chargeTimeTypeOptions = data.savingsChargeTimeTypeOptions;
      data.chargeCalculationTypeOptions = data.savingsChargeCalculationTypeOptions;
      this.flag = true;
      this.showFrequencyOptions = false;
      this.showGLAccount = true;
      this.api.paymentTypes().subscribe((types) => (this.paymentTypeOptions = types));
      this.showenablefreewithdrawal = true;
      this.showpaymenttype = true;
      if (data.freeWithdrawal === true) {
        this.showfreewithdrawalfrequency = true;
        this.showrestartfrequency = true;
      }
      this.showenablepaymenttype = true;
      if (data.isPaymentType !== true) {
        this.showpaymenttype = false;
      }
    } else if (appliesTo === 'Shares') {
      this.showChargePaymentByField = false;
      this.chargeTimeTypeOptions = data.shareChargeTimeTypeOptions;
      this.addfeefrequency = false;
      this.showGLAccount = false;
      this.showPenalty = false;
      this.flag = true;
    } else {
      this.flag = true;
      data.chargeCalculationTypeOptions = data.clientChargeCalculationTypeOptions;
      this.chargeTimeTypeOptions = data.clientChargeTimeTypeOptions;
      this.showFrequencyOptions = false;
      this.showGLAccount = true;
    }

    this.formData = {
      name: data.name,
      active: data.active,
      enableFreeWithdrawalCharge: data.freeWithdrawal,
      enablePaymentType: data.isPaymentType,
      freeWithdrawalFrequency: data.freeWithdrawalChargeFrequency,
      restartCountFrequency: data.restartFrequency,
      countFrequencyType: data.restartFrequencyEnum,
      penalty: data.penalty,
      currencyCode: data.currency?.code,
      chargeAppliesTo: data.chargeAppliesTo?.id,
      chargeTimeType: data.chargeTimeType?.id,
      chargeCalculationType: data.chargeCalculationType?.id,
      amount: data.amount,
    };
    if (data.incomeOrLiabilityAccount) {
      this.formData.incomeAccountId = data.incomeOrLiabilityAccount.id;
    }
    if (data.paymentTypeOptions) {
      this.formData.paymentTypeId = data.paymentTypeOptions.id;
    }
    if (data.taxGroup) {
      this.formData.taxGroupId = data.taxGroup.id;
    }
    if (data.feeFrequency) {
      this.addfeefrequency = 'true';
      this.formData.feeFrequency = data.feeFrequency.id;
      this.formData.feeInterval = data.feeInterval;
    }

    if (this.formData.chargeAppliesTo === 2) {
      const timeType = data.chargeTimeType?.value;
      if (timeType === 'Annual Fee' || timeType === 'Monthly Fee') {
        this.showdatefield = true;
        if (data.feeOnMonthDay) {
          // [month, day] + a fixed year, formatted and parsed back like the legacy controller.
          data.feeOnMonthDay.push(2013);
          this.first.date = new Date(this.fmt.date(data.feeOnMonthDay, 'dd MMMM') as string);
          if (timeType === 'Monthly Fee') {
            this.repeatEvery = true;
            this.formData.feeInterval = data.feeInterval;
          } else {
            this.repeatEvery = false;
          }
        }
      } else {
        this.showdatefield = false;
      }
    } else {
      this.formData.chargePaymentMode = data.chargePaymentMode?.id;
    }
  }

  /** Savings charges: due date for annual/monthly fees, "repeats every" for monthly fees. */
  chargeTimeChange(chargeTimeType: number | undefined): void {
    this.showFrequencyOptions = !(chargeTimeType === 12 && this.template?.chargeAppliesTo?.value === 'Loan');
    if (this.formData.chargeAppliesTo !== 2) {
      return;
    }
    for (const option of this.template?.chargeTimeTypeOptions ?? []) {
      if (chargeTimeType === option.id) {
        if (option.value == 'Annual Fee' || option.value == 'Monthly Fee') {
          this.showdatefield = true;
          this.repeatEvery = option.value == 'Monthly Fee';
        } else {
          this.showdatefield = false;
        }
      }
    }
  }

  filterChargeCalculations(chargeTimeType: number | undefined): (item: EnumOption) => boolean {
    return chargeCalculationFilter(chargeTimeType);
  }

  setOptions(): void {
    const f = this.formData;
    if (f.enableFreeWithdrawalCharge) {
      this.showfreewithdrawalfrequency = true;
      this.showrestartfrequency = true;
    } else {
      // The legacy code tested an undefined `formData.freewithdrawal` here, which is always falsy.
      this.showfreewithdrawalfrequency = false;
      this.showrestartfrequency = false;
    }
    this.showpaymenttype = !!f.enablePaymentType;
    this.showenablepaymenttype = true;
  }

  submit(): void {
    const f = this.formData;
    if (f.chargeAppliesTo === 2) {
      if (this.showdatefield === true) {
        f.monthDayFormat = 'dd MMM';
        f.feeOnMonthDay = this.fmt.date(this.first.date, 'dd MMMM');
      }
    } else if (this.addfeefrequency == 'false') {
      f.feeFrequency = null;
      f.feeInterval = null;
    }
    f.locale = this.fmt.localeCode;
    f.active = f.active || false;
    f.enableFreeWithdrawalCharge = f.enableFreeWithdrawalCharge || false;
    f.enablePaymentType = f.enablePaymentType || false;
    f.penalty = f.penalty || false;
    this.api.update(this.id(), f).subscribe((data) => this.nav.go('/viewcharge/' + data.resourceId));
  }
}
