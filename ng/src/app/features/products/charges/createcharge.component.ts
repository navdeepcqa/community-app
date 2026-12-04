import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { EnumOption, NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import {
  ChargeForm,
  ChargeTemplate,
  ChargesApi,
  PaymentType,
  accountMappingFor,
  chargeCalculationFilter,
  withoutSecondOption,
} from './charges.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/createcharge` (S4-R033), CreateChargeController.js: the "applies to" choice switches the calculation/time type
 * lists; savings annual/monthly fees ask for a due date, monthly/weekly fees for "repeats every", withdrawal fees for
 * free withdrawals and payment type.
 */
@Component({
  selector: 'mifos-p-createcharge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createcharge.html',
})
export class CreatechargeComponent implements OnInit {
  private readonly api = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  template: ChargeTemplate = {};
  formData: ChargeForm = {};
  first: { date?: Date | string } = { date: new Date() };
  paymentTypes: PaymentType[] = [];
  filteredItems: EnumOption[] = [];
  chargeCalculationTypeOptions: EnumOption[] | undefined;
  chargeTimeTypeOptions: EnumOption[] | undefined;
  accountMappingForCharge: NamedOption[] = [];

  showChargePaymentByField: boolean | undefined;
  showGLAccount: boolean | undefined;
  showPenalty = true;
  showFrequencyOptions = false;
  showdatefield = false;
  repeatEvery = false;
  repeatsEveryLabel: string | undefined;
  showenablefreewithdrawal: boolean | undefined;
  showenablepaymenttype: boolean | undefined;
  showfreewithdrawalfrequency = false;
  showrestartfrequency = false;
  showpaymenttype: boolean | undefined;
  addfeefrequency: boolean | string | undefined;

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.template = data;
      this.showChargePaymentByField = true;
      this.chargeCalculationTypeOptions = data.chargeCalculationTypeOptions;
      this.chargeTimeTypeOptions = data.chargeTimeTypeOptions;
      this.accountMappingForCharge = accountMappingFor(data);
    });
    this.api.paymentTypes().subscribe((data) => (this.paymentTypes = data));
    this.api.loanProductTemplate().subscribe((data) => (this.filteredItems = withoutSecondOption(data.repaymentFrequencyTypeOptions)));
  }

  chargeAppliesToSelected(chargeAppliesId: number | undefined): void {
    const t = this.template;
    switch (chargeAppliesId) {
      case 1:
        this.showChargePaymentByField = true;
        this.chargeCalculationTypeOptions = t.loanChargeCalculationTypeOptions;
        this.chargeTimeTypeOptions = t.loanChargeTimeTypeOptions;
        this.showGLAccount = false;
        break;
      case 2:
        this.showChargePaymentByField = false;
        this.chargeCalculationTypeOptions = t.savingsChargeCalculationTypeOptions;
        this.chargeTimeTypeOptions = t.savingsChargeTimeTypeOptions;
        this.addfeefrequency = false;
        this.showGLAccount = true;
        break;
      case 3:
        this.showChargePaymentByField = false;
        this.chargeCalculationTypeOptions = t.clientChargeCalculationTypeOptions;
        this.chargeTimeTypeOptions = t.clientChargeTimeTypeOptions;
        this.addfeefrequency = false;
        this.showGLAccount = true;
        break;
      case 4:
        this.showChargePaymentByField = false;
        this.chargeCalculationTypeOptions = t.shareChargeCalculationTypeOptions;
        this.chargeTimeTypeOptions = t.shareChargeTimeTypeOptions;
        this.addfeefrequency = false;
        this.showGLAccount = false;
        this.showPenalty = false;
        break;
    }
  }

  /** Savings charges: due date for annual/monthly fees, "repeats every" for monthly/weekly fees. */
  chargeTimeChange(chargeTimeType: number | undefined): void {
    // eslint-disable-next-line eqeqeq
    this.showFrequencyOptions = chargeTimeType == 9;
    if (this.showChargePaymentByField !== false) {
      return;
    }
    for (const option of this.chargeTimeTypeOptions ?? []) {
      if (chargeTimeType !== option.id) {
        continue;
      }
      if (option.value == 'Annual Fee' || option.value == 'Monthly Fee') {
        this.showdatefield = true;
        this.showenablefreewithdrawal = false;
        this.showenablepaymenttype = false;
        this.repeatsEveryLabel = 'label.input.months';
        this.repeatEvery = option.value == 'Monthly Fee';
      } else if (option.value == 'Weekly Fee') {
        this.repeatEvery = true;
        this.showdatefield = false;
        this.repeatsEveryLabel = 'label.input.weeks';
        this.showenablefreewithdrawal = false;
        this.showenablepaymenttype = false;
      } else if (option.value == 'Withdrawal Fee') {
        this.showenablefreewithdrawal = true;
        this.showenablepaymenttype = true;
      } else {
        this.showenablefreewithdrawal = false;
        this.showenablepaymenttype = false;
        this.showdatefield = false;
        this.repeatEvery = false;
      }
    }
  }

  setOptions(): void {
    this.showfreewithdrawalfrequency = !!this.formData.enableFreeWithdrawalCharge;
    this.showrestartfrequency = !!this.formData.enableFreeWithdrawalCharge;
    this.showpaymenttype = !!this.formData.enablePaymentType;
  }

  filterChargeCalculations(chargeTimeType: number | undefined): (item: EnumOption) => boolean {
    return chargeCalculationFilter(chargeTimeType);
  }

  submit(): void {
    const f = this.formData;
    if (this.showChargePaymentByField === false && this.showdatefield === true) {
      f.monthDayFormat = 'dd MMM';
      f.feeOnMonthDay = this.fmt.date(this.first.date, 'dd MMMM');
    }
    if ((f.chargeAppliesTo === 1 || f.chargeAppliesTo === 3) && this.addfeefrequency == 'false') {
      f.feeFrequency = null;
      f.feeInterval = null;
    }
    if (!this.showChargePaymentByField) {
      delete f.chargePaymentMode;
    }
    f.active = f.active || false;
    f.enableFreeWithdrawalCharge = f.enableFreeWithdrawalCharge || false;
    f.enablePaymentType = f.enablePaymentType || false;
    f.locale = this.fmt.localeCode;
    f.monthDayFormat = 'dd MMM';
    this.api.create(f).subscribe((data) => this.nav.go('/viewcharge/' + data.resourceId));
  }
}
