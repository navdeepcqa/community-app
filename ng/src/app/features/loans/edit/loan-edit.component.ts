import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import {
  ClientCollateralOption,
  FormCharge,
  FormCollateral,
  LoanApplicationForm,
  LoanFormDates,
  LoanRate,
  LoanSchedule,
  LoanTemplate,
  NamedOption,
} from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { UiConfig, UiConfigService } from '../../../core/ui-config.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/editloanaccount/:id` (S6-R014). Port of editloanaccount.html + EditLoanAccAppController.js. */
@Component({
  selector: 'mifos-loan-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './loan-edit.component.html',
})
export class LoanEditComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  private readonly uiConfig = inject(UiConfigService);
  reverse: boolean | undefined;
  strict: boolean | undefined;
  /** Scope values read by the ported template. */
  @Input() id?: string;
  previewRepayment = false;
  formData: DynamicJson = {};
  chargeFormData: { chargeId?: number } = {};
  collateralFormData: FormCollateral = {};
  collaterals: DynamicJson = [];
  restrictDate = new Date();
  minDate: Date | undefined = undefined;
  date: LoanFormDates = {};
  rateFlag = false;
  collateralAddedDataArray: ClientCollateralOption[] = [];
  charges: DynamicJson = [];
  response: DynamicJson;
  loanaccountinfo: DynamicJson;
  collateralOptions: DynamicJson;
  clientId: number | string | undefined;
  clientName: string | undefined;
  groupId: number | undefined;
  groupName: string | undefined;
  templateType: string | undefined;
  collateralsData: ClientCollateralOption[] | undefined;
  ratesEnabled: DynamicJson;
  collateralObject: ClientCollateralOption | undefined;
  collateralId: number | undefined;
  multiDisburseLoan: boolean | undefined;
  firstChange: boolean | undefined;
  rateOptions: LoanRate[] | undefined;
  currentRate: LoanRate | '' | undefined;
  syncRepaymentsWithMeeting: boolean | undefined;
  repaymentscheduleinfo: DynamicJson;

  ngOnInit(): void {
    this.api.loanGet({ loanId: this.id, template: true, associations: 'charges,collateral,meeting,multiDisburseDetails', staffInSelectedOfficeOnly: true })
      .subscribe((data) => {
        this.loanaccountinfo = data;
        this.api.loanGet({ resourceType: 'template', templateType: 'collateral', productId: data.loanProductId, fields: 'id,loanCollateralOptions' })
          .subscribe((d) => (this.collateralOptions = d.loanCollateralOptions || []));
        if (data.clientId) {
          this.clientId = data.clientId;
          this.clientName = data.clientName;
          this.formData.clientId = this.clientId;
        }
        if (data.group) {
          this.groupId = data.group.id;
          this.groupName = data.group.name;
          this.formData.groupId = this.groupId;
        }
        if (this.clientId && this.groupId) {
          this.templateType = 'jlg';
        } else if (this.groupId) {
          this.templateType = 'group';
        } else if (this.clientId) {
          this.templateType = 'individual';
        }
        this.formData.loanOfficerId = data.loanOfficerId;
        this.formData.loanPurposeId = data.loanPurposeId;
        this.formData.externalId = data.externalId;
        this.api.clientCollaterals({ clientId: this.clientId }).subscribe((d) => {
          this.collateralsData = d;
          if (this.loanaccountinfo!.collateral) {
            for (const lc of this.loanaccountinfo!.collateral) {
              this.collateralsData = this.collateralsData!.filter((x) => x.collateralId !== lc.clientCollateralId);
            }
          }
        });
        this.previewClientLoanAccInfo();
        this.ratesEnabled = this.loanaccountinfo!.isRatesEnabled;
      });
    this.uiConfig.whenEnabled((config) => (this.response = config));
  }

  loanProductChange(loanProductId: number): void {
    const inparams: { resourceType: string; productId: number; templateType?: string; clientId?: number | string; groupId?: number; staffInSelectedOfficeOnly?: boolean } = { resourceType: 'template', productId: loanProductId, templateType: this.templateType };
    if (this.clientId) {
      inparams.clientId = this.clientId;
    }
    if (this.groupId) {
      inparams.groupId = this.groupId;
    }
    inparams.staffInSelectedOfficeOnly = true;
    this.api.loanGet(inparams).subscribe((data) => {
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
    });
    this.api.loanGet({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data) => (this.collateralOptions = data.loanCollateralOptions || []));
  }

  addCollateral(): void {
    this.collateralAddedDataArray.push(this.collateralsData!.filter((c) => this.collateralFormData.collateralId == c.collateralId)[0]);
    this.collateralsData = this.collateralsData!.filter((c) => this.collateralFormData.collateralId != c.collateralId);
    this.collaterals.push({
      collateralId: this.collateralFormData.collateralId,
      quantity: this.collateralFormData.quantity,
      total: this.collateralFormData.total,
      totalCollateral: this.collateralFormData.totalCollateral,
    });
  }

  updateValues(): void {
    this.collateralObject = this.collateralsData!.filter((c) => c.collateralId == this.collateralFormData.collateralId)[0];
    this.collateralFormData.total = this.collateralFormData.quantity! * this.collateralObject.basePrice!;
    this.collateralFormData.totalCollateral = (this.collateralFormData.total * this.collateralObject.pctToBase!) / 100.0;
  }

  deleteCollateral(index: number): void {
    this.collateralId = this.collaterals[index].collateralId;
    this.collateralObject = this.collateralAddedDataArray.filter((c) => c.collateralId == this.collateralId)[0];
    this.collateralsData!.push(this.collateralObject);
    this.collaterals.splice(index, 1);
  }

  previewClientLoanAccInfo(): void {
    const info = this.loanaccountinfo!;
    const f = this.formData;
    this.previewRepayment = false;
    for (const c of info.charges ?? []) {
      if (c.dueDate) {
        if (c.chargeTimeType!.value == 'Disbursement' || c.chargeTimeType!.value == 'Tranche Disbursement') {
          c.dueDate = null;
        } else {
          c.dueDate = new Date(c.dueDate as string);
        }
      }
    }
    this.charges = info.charges || [];
    f.disbursementData = info.disbursementDetails || [];
    for (const d of f.disbursementData) {
      d.expectedDisbursementDate = new Date(d.expectedDisbursementDate as string);
    }
    if (info.timeline!.submittedOnDate) f.submittedOnDate = new Date(info.timeline!.submittedOnDate as string);
    if (info.timeline!.expectedDisbursementDate) f.expectedDisbursementDate = new Date(info.timeline!.expectedDisbursementDate as string);
    if (info.interestChargedFromDate) f.interestChargedFromDate = new Date(info.interestChargedFromDate as string);
    if (info.expectedFirstRepaymentOnDate) f.repaymentsStartingFromDate = new Date(info.expectedFirstRepaymentOnDate as string);
    this.multiDisburseLoan = info.multiDisburseLoan;
    f.productId = info.loanProductId;
    f.fundId = info.fundId;
    f.principal = info.principal;
    f.loanTermFrequency = info.termFrequency;
    f.loanTermFrequencyType = info.termPeriodFrequencyType!.id;
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType!.id;
    if (info.repaymentFrequencyNthDayType != null) f.repaymentFrequencyNthDayType = info.repaymentFrequencyNthDayType.id;
    if (info.repaymentFrequencyDayOfWeekType != null) f.repaymentFrequencyDayOfWeekType = info.repaymentFrequencyDayOfWeekType.id;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.interestRateFrequencyType = info.interestRateFrequencyType!.id;
    f.amortizationType = info.amortizationType!.id;
    f.fixedPrincipalPercentagePerInstallment = info.fixedPrincipalPercentagePerInstallment;
    f.interestType = info.interestType!.id;
    f.isEqualAmortization = info.isEqualAmortization;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType!.id;
    f.allowPartialPeriodInterestCalcualtion = info.allowPartialPeriodInterestCalcualtion;
    f.inArrearsTolerance = info.inArrearsTolerance;
    f.graceOnPrincipalPayment = info.graceOnPrincipalPayment;
    f.graceOnInterestPayment = info.graceOnInterestPayment;
    f.graceOnArrearsAgeing = info.graceOnArrearsAgeing;
    f.transactionProcessingStrategyId = info.transactionProcessingStrategyId;
    f.graceOnInterestCharged = info.graceOnInterestCharged;
    f.syncDisbursementWithMeeting = info.syncDisbursementWithMeeting;
    f.fixedEmiAmount = info.fixedEmiAmount;
    f.maxOutstandingLoanBalance = info.maxOutstandingLoanBalance;
    f.createStandingInstructionAtDisbursement = info.createStandingInstructionAtDisbursement;
    f.isTopup = info.isTopup;
    f.loanIdToClose = info.closureLoanId;
    if (info.meeting) f.syncRepaymentsWithMeeting = true;
    if (info.linkedAccount) f.linkAccountId = info.linkedAccount.id;
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData!.recalculationRestFrequencyDate) {
      this.date.recalculationRestFrequencyDate = new Date(info.interestRecalculationData!.recalculationRestFrequencyDate as string);
    }
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData!.recalculationCompoundingFrequencyDate) {
      this.date.recalculationCompoundingFrequencyDate = new Date(info.interestRecalculationData!.recalculationCompoundingFrequencyDate as string);
    }
    f.interestRateDifferential = info.interestRateDifferential;
    f.isFloatingInterestRate = info.isFloatingInterestRate;
    f.rates = info.rates;
    this.firstChange = false;
    this.rateOptions = info.product!.rates!.filter((rate: LoanRate) => !f.rates!.some((added: LoanRate) => rate.id === added.id));
    this.rateFlag = !!(f.rates && f.rates.length > 0);
  }

  rateSelected(currentRate: LoanRate | '' | undefined): void {
    if (currentRate && !this.checkIfRateAlreadyExist(currentRate)) {
      this.rateFlag = true;
      this.formData.rates!.push(currentRate);
      this.rateOptions!.splice(this.rateOptions!.indexOf(currentRate), 1);
      this.currentRate = '';
      this.calculateRates();
    }
  }

  checkIfRateAlreadyExist(currentRate: LoanRate): boolean {
    return this.formData.rates!.some((rate: LoanRate) => rate.id === currentRate.id);
  }

  calculateRates(): void {
    let total: number | undefined = 0;
    this.formData.rates!.forEach((rate: LoanRate) => (total! += rate.percentage));
    if (total === 0) {
      this.rateFlag = false;
      total = undefined;
    }
    this.formData.interestRatePerPeriod = total;
  }

  deleteRate(index: number): void {
    this.rateOptions!.push(this.formData.rates![index]);
    this.formData.rates!.splice(index, 1);
    this.calculateRates();
  }

  addCharge(): void {
    if (this.chargeFormData.chargeId) {
      this.api.charge({ chargeId: this.chargeFormData.chargeId, template: 'true' }).subscribe((data: FormCharge) => {
        data.chargeId = data.id as number;
        data.id = null;
        data.amountOrPercentage = data.amount;
        this.charges.push(data);
        this.chargeFormData.chargeId = undefined;
      });
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  addTranches(): void {
    this.formData.disbursementData!.push({});
  }

  deleteTranches(index: number): void {
    this.formData.disbursementData!.splice(index, 1);
  }

  syncRepaymentsWithMeetingchange(): void {
    if (!this.formData.syncRepaymentsWithMeeting) {
      this.formData.syncDisbursementWithMeeting = false;
    }
  }

  syncDisbursementWithMeetingchange(): void {
    if (this.formData.syncDisbursementWithMeeting) {
      this.formData.syncRepaymentsWithMeeting = true;
    }
  }

  private dates(f: LoanApplicationForm): void {
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.loanType = this.templateType;
    f.expectedDisbursementDate = this.fmt.dateOrValue(f.expectedDisbursementDate, this.fmt.dateFormat);
    f.submittedOnDate = this.fmt.dateOrValue(f.submittedOnDate, this.fmt.dateFormat);
    f.interestChargedFromDate = this.fmt.dateOrValue(f.interestChargedFromDate, this.fmt.dateFormat);
    f.repaymentsStartingFromDate = this.fmt.dateOrValue(f.repaymentsStartingFromDate, this.fmt.dateFormat);
  }

  previewRepayments(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: FormCharge) => ({ chargeId: c.chargeId, amount: c.amountOrPercentage, dueDate: this.fmt.dateOrValue(c.dueDate, this.fmt.dateFormat) }));
    }
    for (const d of f.disbursementData ?? []) {
      d.expectedDisbursementDate = this.fmt.dateOrValue(d.expectedDisbursementDate, this.fmt.dateFormat);
    }
    if (f.syncRepaymentsWithMeeting) {
      if (this.loanaccountinfo!.calendarOptions) {
        f.calendarId = this.loanaccountinfo!.calendarOptions[0].id;
      }
      this.syncRepaymentsWithMeeting = f.syncRepaymentsWithMeeting;
    }
    delete f.syncRepaymentsWithMeeting;
    this.dates(f);
    if (!this.loanaccountinfo!.isLoanProductLinkedToFloatingRate) {
      delete f.interestRateDifferential;
      delete f.isFloatingInterestRate;
    }
    this.api.loanSave<LoanSchedule>({ command: 'calculateLoanSchedule' }, f).subscribe((data) => {
      this.repaymentscheduleinfo = data;
      this.previewRepayment = true;
      f.syncRepaymentsWithMeeting = this.syncRepaymentsWithMeeting;
    });
  }

  submit(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    for (const d of f.disbursementData ?? []) {
      d.expectedDisbursementDate = this.fmt.dateOrValue(d.expectedDisbursementDate, this.fmt.dateFormat);
    }
    f.charges = this.charges.map((c: FormCharge) => ({ id: c.id, chargeId: c.chargeId, amount: c.amountOrPercentage, dueDate: this.fmt.dateOrValue(c.dueDate, this.fmt.dateFormat) }));
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: FormCollateral) => ({ clientCollateralId: c.collateralId, quantity: c.quantity! * 1.0 }));
      if (this.loanaccountinfo!.collateral) {
        for (const lc of this.loanaccountinfo!.collateral) {
          this.collateralsData = this.collateralsData!.filter((x) => x.collateralId !== lc.clientCollateralId);
          f.collateral.push({ clientCollateralId: lc.clientCollateralId, id: lc.id, quantity: lc.quantity });
        }
      }
    }
    if (f.syncRepaymentsWithMeeting) {
      if (this.loanaccountinfo!.calendarOptions) {
        f.calendarId = this.loanaccountinfo!.calendarOptions[0].id;
      }
    }
    delete f.syncRepaymentsWithMeeting;
    delete f.interestRateFrequencyType;
    if (!this.loanaccountinfo!.isLoanProductLinkedToFloatingRate) {
      delete f.interestRateDifferential;
      delete f.isFloatingInterestRate;
    }
    this.dates(f);
    if (this.date.recalculationRestFrequencyDate) {
      f.recalculationRestFrequencyDate = this.fmt.dateOrValue(this.date.recalculationRestFrequencyDate, this.fmt.dateFormat);
    }
    if (this.date.recalculationCompoundingFrequencyDate) {
      f.recalculationCompoundingFrequencyDate = this.fmt.dateOrValue(this.date.recalculationCompoundingFrequencyDate, this.fmt.dateFormat);
    }
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    this.api.loanPut({ loanId: this.id }, f).subscribe((data) => this.nav.navigate('/viewloanaccount/' + data.loanId));
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.id);
  }
}
