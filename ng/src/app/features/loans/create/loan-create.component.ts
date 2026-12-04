import { ChangeDetectionStrategy, Component, DoCheck, Input, NO_ERRORS_SCHEMA, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import {
  ClientCollateralOption,
  DataTableColumn,
  DataTableEntry,
  DynamicJson,
  FormCharge,
  FormCollateral,
  LoanApplicationForm,
  LoanDataTable,
  LoanFormDates,
  LoanRate,
  LoanReview,
  LoanSchedule,
  LoanTemplate,
  NamedOption,
} from '../loans.models';
import { TranslateService } from '@ngx-translate/core';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { UiConfig, UiConfigService } from '../../../core/ui-config.service';
import { sameOption } from '../../../shared/forms';

/**
 * Routes `#/newclientloanaccount/:clientId`, `#/newgrouploanaccount/:groupId` and
 * `#/newindividualjlgloanaccount/:groupId/:clientId` (S6-R001–R003). Port of newloanaccount.html +
 * NewLoanAccAppController.js: the loan application wizard (details, terms, charges and collateral, product data tables,
 * review), the repayment schedule preview and the create request — same bodies as the baseline.
 */
@Component({
  selector: 'mifos-loan-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './loan-create.component.html',
})
export class LoanCreateComponent implements OnInit, DoCheck {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  private readonly uiConfig = inject(UiConfigService);
  private readonly translateService = inject(TranslateService);
  reverse: boolean | undefined;
  strict: boolean | undefined;
  /** Scope values read by the ported template. */
  clientName: string | undefined;
  collateralId: number | undefined;
  collateralObject: ClientCollateralOption | undefined;
  collateralOptions: DynamicJson;
  columnHeaders: DataTableColumn[] = [];
  currentRate: LoanRate | '' | undefined;
  dateFormat: string | undefined;
  groupName: string | undefined;
  loanaccountinfo: DynamicJson;
  multiDisburseLoan: boolean | undefined;
  products: NamedOption[] | undefined;
  rateOptions: LoanRate[] = [];
  ratesEnabled: DynamicJson;
  repaymentscheduleinfo: DynamicJson;
  syncRepaymentsWithMeeting: boolean | undefined;
  @Input() clientId?: string;
  @Input() groupId?: string;

  previewRepayment = false;
  restrictDate = new Date();
  minDate: Date | undefined = undefined;
  formData: DynamicJson = { datatables: [] };
  loandetails: LoanReview = {};
  chargeFormData: { chargeId?: number } = {};
  collateralFormData: FormCollateral = {};
  inparams: {
    resourceType: string;
    activeOnly: string;
    clientId?: string;
    groupId?: string;
    templateType?: string;
    staffInSelectedOfficeOnly?: boolean;
    productId?: number;
  } = { resourceType: 'template', activeOnly: 'true' };
  date: LoanFormDates = { first: new Date() };
  formDat: DynamicJson = { datatables: [] };
  datatables: DynamicJson = [];
  noOfTabs = 1;
  step = '-';
  tf = 'HH:mm';
  loanApp = 'LoanApp';
  customSteps: unknown[] = [];
  tempDataTables: LoanDataTable[] = [];
  disabled = true;
  rateFlag = false;
  collateralAddedDataArray: ClientCollateralOption[] = [];
  /** `{}` on the legacy scope until a product is chosen; an empty list renders the same. */
  collateralsData: ClientCollateralOption[] = [];
  addedCollateral: Record<string, never> = {};
  charges: DynamicJson = [];
  collaterals: DynamicJson = [];
  response: DynamicJson;
  private lastFormData = '';

  /** `scope.translate` ($translate) for the template. */
  get translate(): (key: string) => string {
    return (key: string) => this.translateService.instant(key);
  }

  ngOnInit(): void {
    if (this.clientId) {
      this.inparams.clientId = this.clientId;
      this.formData.clientId = this.clientId;
    }
    if (this.groupId) {
      this.inparams.groupId = this.groupId;
      this.formData.groupId = this.groupId;
    }
    if (this.clientId && this.groupId) {
      this.inparams.templateType = 'jlg';
    } else if (this.groupId) {
      this.inparams.templateType = 'group';
    } else if (this.clientId) {
      this.inparams.templateType = 'individual';
    }
    this.inparams.staffInSelectedOfficeOnly = true;
    this.api.loanGet(this.inparams).subscribe((data) => {
      this.products = data.productOptions;
      console.log(this.products);
      this.ratesEnabled = data.isRatesEnabled;
      if (data.clientName) {
        this.clientName = data.clientName;
      }
      if (data.group) {
        this.groupName = data.group.name;
      }
    });
    this.uiConfig.whenEnabled((config) => (this.response = config));
  }

  /** `scope.$watch('formData', …, true)`: the review step mirrors the form (deep watch). */
  ngDoCheck(): void {
    let snapshot: string;
    try {
      snapshot = JSON.stringify(this.formData);
    } catch {
      return;
    }
    if (snapshot !== this.lastFormData) {
      this.lastFormData = snapshot;
      this.loandetails = Object.assign(this.loandetails, this.formData);
    }
  }

  loanProductChange(loanProductId: number): void {
    this.inparams.productId = loanProductId;
    this.api.clientCollaterals({ clientId: this.clientId, prodId: loanProductId }).subscribe((data) => {
      this.collateralsData = data.filter((collateral) => collateral.quantity != 0);
    });
    this.api.loanGet(this.inparams).subscribe((data) => {
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
      this.loandetails.interestValue = data.interestType!.value;
      this.loandetails.amortizationValue = data.amortizationType!.value;
      this.loandetails.interestCalculationPeriodValue = data.interestCalculationPeriodType!.value;
      this.loandetails.transactionProcessingStrategyValue = this.formValue(data.transactionProcessingStrategyOptions, this.formData.transactionProcessingStrategyId, 'id', 'name');
      this.datatables = data.datatables;
      this.handleDatatables(this.datatables);
      this.disabled = false;
    });
    this.api.loanGet({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data) => (this.collateralOptions = data.loanCollateralOptions || []));
  }

  handleDatatables(datatables: LoanDataTable[] | undefined): void {
    if (datatables !== undefined && datatables.length > 0) {
      this.formData.datatables = [];
      this.formDat.datatables = [];
      this.noOfTabs = datatables.length + 1;
      datatables.forEach((datatable: LoanDataTable, index: number) => {
        this.updateColumnHeaders(datatable.columnHeaderData);
        datatable.columnHeaderData.forEach((_colHeader, i) => {
          if (isEmpty(this.formDat.datatables[index])) {
            this.formDat.datatables[index] = { data: {} };
          }
          if (isEmpty(this.formData.datatables![index])) {
            this.formData.datatables![index] = { registeredTableName: datatable.registeredTableName, data: { locale: this.fmt.localeCode } };
          }
          if (datatable.columnHeaderData[i].columnDisplayType == 'DATETIME') {
            this.formDat.datatables[index].data[datatable.columnHeaderData[i].columnName] = {};
          }
        });
      });
    }
  }

  updateColumnHeaders(columnHeaderData: DataTableColumn[]): void {
    let colName = columnHeaderData[0].columnName;
    if (colName == 'id') {
      columnHeaderData.splice(0, 1);
    }
    colName = columnHeaderData[0].columnName;
    if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
      columnHeaderData.splice(0, 1);
    }
  }

  resetPreviewFlag(): void {
    this.previewRepayment = !this.previewRepayment;
  }

  previewClientLoanAccInfo(): void {
    const info = this.loanaccountinfo!;
    const f = this.formData;
    this.previewRepayment = false;
    this.charges = info.charges || [];
    f.disbursementData = info.disbursementDetails || [];
    this.collaterals = [];
    if (info.calendarOptions) {
      f.syncRepaymentsWithMeeting = true;
      f.syncDisbursementWithMeeting = true;
    }
    this.multiDisburseLoan = info.multiDisburseLoan;
    f.productId = info.loanProductId;
    f.fundId = info.fundId;
    f.principal = info.principal;
    f.loanTermFrequency = info.termFrequency;
    f.loanTermFrequencyType = info.termPeriodFrequencyType!.id;
    this.loandetails.loanTermFrequencyValue = info.termPeriodFrequencyType!.value;
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType!.id;
    this.loandetails.repaymentFrequencyValue = info.repaymentFrequencyType!.value;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.amortizationType = info.amortizationType!.id;
    f.fixedPrincipalPercentagePerInstallment = info.fixedPrincipalPercentagePerInstallment;
    f.isEqualAmortization = info.isEqualAmortization;
    this.loandetails.amortizationValue = info.amortizationType!.value;
    f.interestType = info.interestType!.id;
    this.loandetails.interestValue = info.interestType!.value;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType!.id;
    this.loandetails.interestCalculationPeriodValue = info.interestCalculationPeriodType!.value;
    f.allowPartialPeriodInterestCalcualtion = info.allowPartialPeriodInterestCalcualtion;
    f.inArrearsTolerance = info.inArrearsTolerance;
    f.graceOnPrincipalPayment = info.graceOnPrincipalPayment;
    f.graceOnInterestPayment = info.graceOnInterestPayment;
    f.graceOnArrearsAgeing = info.graceOnArrearsAgeing;
    f.transactionProcessingStrategyId = info.transactionProcessingStrategyId;
    this.loandetails.transactionProcessingStrategyValue = this.formValue(info.transactionProcessingStrategyOptions, f.transactionProcessingStrategyId, 'id', 'name');
    f.graceOnInterestCharged = info.graceOnInterestCharged;
    f.fixedEmiAmount = info.fixedEmiAmount;
    f.maxOutstandingLoanBalance = info.maxOutstandingLoanBalance;
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData!.recalculationRestFrequencyDate) {
      this.date.recalculationRestFrequencyDate = new Date(info.interestRecalculationData!.recalculationRestFrequencyDate as string);
    }
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData!.recalculationCompoundingFrequencyDate) {
      this.date.recalculationCompoundingFrequencyDate = new Date(info.interestRecalculationData!.recalculationCompoundingFrequencyDate as string);
    }
    if (info.isLoanProductLinkedToFloatingRate) {
      f.isFloatingInterestRate = false;
    }
    this.loandetails = structuredClone(f);
    this.loandetails.productName = this.formValue(this.products, f.productId, 'id', 'name');
    f.rates = info.product!.rates;
    if (f.rates && f.rates.length > 0) {
      this.rateFlag = true;
    }
    this.rateOptions = [];
  }

  rateSelected(currentRate: LoanRate | '' | undefined): void {
    if (currentRate && !this.checkIfRateAlreadyExist(currentRate)) {
      this.rateFlag = true;
      this.formData.rates!.push(currentRate);
      this.rateOptions.splice(this.rateOptions.indexOf(currentRate), 1);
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
      total = undefined;
      this.rateFlag = false;
    }
    this.formData.interestRatePerPeriod = total;
  }

  deleteRate(index: number): void {
    this.rateOptions.push(this.formData.rates![index]);
    this.formData.rates!.splice(index, 1);
    this.calculateRates();
  }

  /** `_.find(array, o => o[findattr] === model)[retAttr]` (throws like the legacy helper when nothing matches). */
  formValue<T extends object>(array: T[] | undefined, model: unknown, findattr?: string, retAttr?: string): DynamicJson {
    findattr = findattr ? findattr : 'id';
    retAttr = retAttr ? retAttr : 'value';
    console.log(findattr, retAttr, model);
    return ((array || []).find((obj) => (obj as Record<string, unknown>)[findattr!] === model) as Record<string, unknown>)[retAttr];
  }

  addCharge(): void {
    if (this.chargeFormData.chargeId) {
      this.api.charge({ chargeId: this.chargeFormData.chargeId, template: 'true' }).subscribe((data: FormCharge) => {
        data.chargeId = data.id as number;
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

  addCollateral(): void {
    this.collateralAddedDataArray.push(this.collateralsData.filter((c) => this.collateralFormData.collateralId == c.collateralId)[0]);
    this.collateralsData = this.collateralsData.filter((c) => this.collateralFormData.collateralId != c.collateralId);
    this.collaterals.push({
      collateralId: this.collateralFormData.collateralId,
      quantity: this.collateralFormData.quantity,
      total: this.collateralFormData.total,
      totalCollateral: this.collateralFormData.totalCollateral,
    });
  }

  updateValues(): void {
    this.collateralObject = this.collateralsData.filter((c) => c.collateralId == this.collateralFormData.collateralId)[0];
    this.collateralFormData.total = this.collateralFormData.quantity! * this.collateralObject.basePrice!;
    this.collateralFormData.totalCollateral = (this.collateralFormData.total * this.collateralObject.pctToBase!) / 100.0;
  }

  deleteCollateral(index: number): void {
    this.collateralId = this.collaterals[index].collateralId;
    this.collateralObject = this.collateralAddedDataArray.filter((c) => c.collateralId == this.collateralId)[0];
    this.collateralsData.push(this.collateralObject);
    this.collaterals.splice(index, 1);
  }

  previewRepayments(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    if (f.datatables === undefined || f.datatables.length == 0) {
      delete f.datatables;
    }
    const reqFirstDate = this.fmt.dateOrValue(this.date.first, this.fmt.dateFormat);
    const reqSecondDate = this.fmt.dateOrValue(this.date.second, this.fmt.dateFormat);
    const reqThirdDate = this.fmt.dateOrValue(this.date.third, this.fmt.dateFormat);
    const reqFourthDate = this.fmt.dateOrValue(this.date.fourth, this.fmt.dateFormat);
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: FormCharge) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.fmt.dateOrValue(c.dueDate, this.fmt.dateFormat) }));
    }
    if (f.disbursementData!.length > 0) {
      for (const d of f.disbursementData ?? []) {
        d.expectedDisbursementDate = this.fmt.dateOrValue(d.expectedDisbursementDate, this.fmt.dateFormat);
      }
    }
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: FormCollateral) => ({ type: c.type, value: c.value, description: c.description }));
    }
    if (f.syncRepaymentsWithMeeting) {
      f.calendarId = this.loanaccountinfo!.calendarOptions![0].id;
      this.syncRepaymentsWithMeeting = f.syncRepaymentsWithMeeting;
    }
    delete f.syncRepaymentsWithMeeting;
    f.interestChargedFromDate = reqThirdDate;
    f.repaymentsStartingFromDate = reqFourthDate;
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.loanType = this.inparams.templateType;
    f.expectedDisbursementDate = reqSecondDate;
    f.submittedOnDate = reqFirstDate;
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    this.api.loanSave<LoanSchedule>({ command: 'calculateLoanSchedule' }, f).subscribe((data) => {
      this.repaymentscheduleinfo = data;
      this.previewRepayment = true;
      f.syncRepaymentsWithMeeting = this.syncRepaymentsWithMeeting;
    });
  }

  fieldType(type: string | undefined): string {
    let fieldType = '';
    if (type) {
      if (type == 'CODELOOKUP' || type == 'CODEVALUE') fieldType = 'SELECT';
      else if (type == 'DATE') fieldType = 'DATE';
      else if (type == 'DATETIME') fieldType = 'DATETIME';
      else if (type == 'BOOLEAN') fieldType = 'BOOLEAN';
      else fieldType = 'TEXT';
    }
    return fieldType;
  }

  submit(): void {
    const f = this.formData;
    delete f.charges;
    delete f.collateral;
    const reqFirstDate = this.fmt.dateOrValue(this.date.first, this.fmt.dateFormat);
    const reqSecondDate = this.fmt.dateOrValue(this.date.second, this.fmt.dateFormat);
    const reqThirdDate = this.fmt.dateOrValue(this.date.third, this.fmt.dateFormat);
    const reqFourthDate = this.fmt.dateOrValue(this.date.fourth, this.fmt.dateFormat);
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: FormCharge) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.fmt.dateOrValue(c.dueDate, this.fmt.dateFormat) }));
    }
    if (f.disbursementData!.length > 0) {
      for (const d of f.disbursementData ?? []) {
        d.expectedDisbursementDate = this.fmt.dateOrValue(d.expectedDisbursementDate, this.fmt.dateFormat);
      }
    }
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: FormCollateral) => ({ clientCollateralId: c.collateralId, quantity: c.quantity! * 1.0 }));
    }
    if (f.syncRepaymentsWithMeeting) {
      f.calendarId = this.loanaccountinfo!.calendarOptions![0].id;
    }
    delete f.syncRepaymentsWithMeeting;
    f.interestChargedFromDate = reqThirdDate;
    f.repaymentsStartingFromDate = reqFourthDate;
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.loanType = this.inparams.templateType;
    f.expectedDisbursementDate = reqSecondDate;
    f.submittedOnDate = reqFirstDate;
    f.createStandingInstructionAtDisbursement = f.createStandingInstructionAtDisbursement;
    if (this.date.recalculationRestFrequencyDate) {
      f.recalculationRestFrequencyDate = this.fmt.dateOrValue(this.date.recalculationRestFrequencyDate, this.fmt.dateFormat);
    }
    if (this.date.recalculationCompoundingFrequencyDate) {
      f.recalculationCompoundingFrequencyDate = this.fmt.dateOrValue(this.date.recalculationCompoundingFrequencyDate, this.fmt.dateFormat);
    }
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    if (this.datatables !== undefined && this.datatables.length > 0) {
      this.datatables.forEach((datatable: LoanDataTable, index: number) => {
        this.columnHeaders = datatable.columnHeaderData;
        this.columnHeaders.forEach((_c, i) => {
          this.dateFormat = this.fmt.dateFormat + ' ' + this.tf;
          const col = this.columnHeaders[i];
          const val = this.formDat.datatables[index].data[col.columnName];
          if (col.columnDisplayType == 'DATE') {
            if (val !== undefined) {
              f.datatables![index].data[col.columnName] = this.fmt.dateOrValue(val, this.dateFormat);
              f.datatables![index].data['dateFormat'] = this.dateFormat;
            }
          } else if (col.columnDisplayType == 'DATETIME') {
            if (val.date !== undefined && val.time !== undefined) {
              f.datatables![index].data[col.columnName] = this.fmt.dateOrValue(val.date, this.fmt.dateFormat) + ' ' + this.fmt.dateOrValue(val.time, this.tf);
              f.datatables![index].data['dateFormat'] = this.dateFormat;
            }
          }
        });
      });
    } else {
      delete f.datatables;
    }
    // loanResource.save(formData): a single object is the request body
    this.api.loanSave(null, f).subscribe((data) => this.nav.navigate('/viewloanaccount/' + data.loanId));
  }

  cancel(): void {
    if (this.groupId) {
      this.nav.navigate('/viewgroup/' + this.groupId);
    } else if (this.clientId) {
      this.nav.navigate('/viewclient/' + this.clientId);
    }
  }
}

/** `_.isEmpty`. */
function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (Array.isArray(value) || typeof value === 'string') return value.length === 0;
  return Object.keys(value as object).length === 0;
}
