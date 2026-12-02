import { ChangeDetectionStrategy, Component, DoCheck, Input, NO_ERRORS_SCHEMA, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';
import { appendUiConfig } from '../ui-config';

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
export class LoanCreateComponent extends LegacyScreen implements OnInit, DoCheck {
  reverse: Any;
  strict: Any;
  /** Scope values read by the ported template. */
  clientName: Any;
  collateralId: Any;
  collateralObject: Any;
  collateralOptions: Any;
  columnHeaders: Any;
  currentRate: Any;
  dateFormat: Any;
  groupName: Any;
  loanaccountinfo: Any;
  multiDisburseLoan: Any;
  products: Any;
  rateOptions: Any;
  ratesEnabled: Any;
  repaymentscheduleinfo: Any;
  syncRepaymentsWithMeeting: Any;
  @Input() clientId?: string;
  @Input() groupId?: string;

  previewRepayment = false;
  restrictDate = new Date();
  minDate: Any = undefined;
  formData: Any = { datatables: [] };
  loandetails: Any = {};
  chargeFormData: Any = {};
  collateralFormData: Any = {};
  inparams: Any = { resourceType: 'template', activeOnly: 'true' };
  date: Any = { first: new Date() };
  formDat: Any = { datatables: [] };
  datatables: Any = [];
  noOfTabs = 1;
  step = '-';
  tf = 'HH:mm';
  loanApp = 'LoanApp';
  customSteps: Any[] = [];
  tempDataTables: Any[] = [];
  disabled = true;
  rateFlag = false;
  collateralAddedDataArray: Any[] = [];
  /** `{}` on the legacy scope until a product is chosen; an empty list renders the same. */
  collateralsData: Any = [];
  addedCollateral: Any = {};
  charges: Any = [];
  collaterals: Any = [];
  response: Any;
  private lastFormData = '';

  /** `scope.translate` ($translate) for the template. */
  get translate(): Any {
    return (key: string) => this.instant(key);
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
    this.resourceFactory.loanResource.get(this.inparams).subscribe((data: Any) => {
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
    appendUiConfig(this.bridge, this);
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

  loanProductChange(loanProductId: Any): void {
    this.inparams.productId = loanProductId;
    this.resourceFactory.clientcollateralTemplateResource.getAllCollaterals({ clientId: this.clientId, prodId: loanProductId }).subscribe((data: Any) => {
      this.collateralsData = data.filter((collateral: Any) => collateral.quantity != 0);
    });
    this.resourceFactory.loanResource.get(this.inparams).subscribe((data: Any) => {
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
      this.loandetails.interestValue = data.interestType.value;
      this.loandetails.amortizationValue = data.amortizationType.value;
      this.loandetails.interestCalculationPeriodValue = data.interestCalculationPeriodType.value;
      this.loandetails.transactionProcessingStrategyValue = this.formValue(data.transactionProcessingStrategyOptions, this.formData.transactionProcessingStrategyId, 'id', 'name');
      this.datatables = data.datatables;
      this.handleDatatables(this.datatables);
      this.disabled = false;
    });
    this.resourceFactory.loanResource
      .get({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data: Any) => (this.collateralOptions = data.loanCollateralOptions || []));
  }

  handleDatatables(datatables: Any): void {
    if (datatables !== undefined && datatables.length > 0) {
      this.formData.datatables = [];
      this.formDat.datatables = [];
      this.noOfTabs = datatables.length + 1;
      datatables.forEach((datatable: Any, index: number) => {
        this.updateColumnHeaders(datatable.columnHeaderData);
        datatable.columnHeaderData.forEach((_colHeader: Any, i: number) => {
          if (isEmpty(this.formDat.datatables[index])) {
            this.formDat.datatables[index] = { data: {} };
          }
          if (isEmpty(this.formData.datatables[index])) {
            this.formData.datatables[index] = { registeredTableName: datatable.registeredTableName, data: { locale: this.localeCode } };
          }
          if (datatable.columnHeaderData[i].columnDisplayType == 'DATETIME') {
            this.formDat.datatables[index].data[datatable.columnHeaderData[i].columnName] = {};
          }
        });
      });
    }
  }

  updateColumnHeaders(columnHeaderData: Any): void {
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
    const info = this.loanaccountinfo;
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
    f.loanTermFrequencyType = info.termPeriodFrequencyType.id;
    this.loandetails.loanTermFrequencyValue = info.termPeriodFrequencyType.value;
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType.id;
    this.loandetails.repaymentFrequencyValue = info.repaymentFrequencyType.value;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.amortizationType = info.amortizationType.id;
    f.fixedPrincipalPercentagePerInstallment = info.fixedPrincipalPercentagePerInstallment;
    f.isEqualAmortization = info.isEqualAmortization;
    this.loandetails.amortizationValue = info.amortizationType.value;
    f.interestType = info.interestType.id;
    this.loandetails.interestValue = info.interestType.value;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType.id;
    this.loandetails.interestCalculationPeriodValue = info.interestCalculationPeriodType.value;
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
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData.recalculationRestFrequencyDate) {
      this.date.recalculationRestFrequencyDate = new Date(info.interestRecalculationData.recalculationRestFrequencyDate);
    }
    if (info.isInterestRecalculationEnabled && info.interestRecalculationData.recalculationCompoundingFrequencyDate) {
      this.date.recalculationCompoundingFrequencyDate = new Date(info.interestRecalculationData.recalculationCompoundingFrequencyDate);
    }
    if (info.isLoanProductLinkedToFloatingRate) {
      f.isFloatingInterestRate = false;
    }
    this.loandetails = structuredClone(f);
    this.loandetails.productName = this.formValue(this.products, f.productId, 'id', 'name');
    f.rates = info.product.rates;
    if (f.rates && f.rates.length > 0) {
      this.rateFlag = true;
    }
    this.rateOptions = [];
  }

  rateSelected(currentRate: Any): void {
    if (currentRate && !this.checkIfRateAlreadyExist(currentRate)) {
      this.rateFlag = true;
      this.formData.rates.push(currentRate);
      this.rateOptions.splice(this.rateOptions.indexOf(currentRate), 1);
      this.currentRate = '';
      this.calculateRates();
    }
  }

  checkIfRateAlreadyExist(currentRate: Any): boolean {
    return this.formData.rates.some((rate: Any) => rate.id === currentRate.id);
  }

  calculateRates(): void {
    let total: Any = 0;
    this.formData.rates.forEach((rate: Any) => (total += rate.percentage));
    if (total === 0) {
      total = undefined;
      this.rateFlag = false;
    }
    this.formData.interestRatePerPeriod = total;
  }

  deleteRate(index: number): void {
    this.rateOptions.push(this.formData.rates[index]);
    this.formData.rates.splice(index, 1);
    this.calculateRates();
  }

  /** `_.find(array, o => o[findattr] === model)[retAttr]` (throws like the legacy helper when nothing matches). */
  formValue(array: Any, model: Any, findattr?: string, retAttr?: string): Any {
    findattr = findattr ? findattr : 'id';
    retAttr = retAttr ? retAttr : 'value';
    console.log(findattr, retAttr, model);
    return (array || []).find((obj: Any) => obj[findattr!] === model)[retAttr];
  }

  addCharge(): void {
    if (this.chargeFormData.chargeId) {
      this.resourceFactory.chargeResource.get({ chargeId: this.chargeFormData.chargeId, template: 'true' }).subscribe((data: Any) => {
        data.chargeId = data.id;
        this.charges.push(data);
        this.chargeFormData.chargeId = undefined;
      });
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  addTranches(): void {
    this.formData.disbursementData.push({});
  }

  deleteTranches(index: number): void {
    this.formData.disbursementData.splice(index, 1);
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
    this.collateralAddedDataArray.push(this.collateralsData.filter((c: Any) => this.collateralFormData.collateralId == c.collateralId)[0]);
    this.collateralsData = this.collateralsData.filter((c: Any) => this.collateralFormData.collateralId != c.collateralId);
    this.collaterals.push({
      collateralId: this.collateralFormData.collateralId,
      quantity: this.collateralFormData.quantity,
      total: this.collateralFormData.total,
      totalCollateral: this.collateralFormData.totalCollateral,
    });
  }

  updateValues(): void {
    this.collateralObject = this.collateralsData.filter((c: Any) => c.collateralId == this.collateralFormData.collateralId)[0];
    this.collateralFormData.total = this.collateralFormData.quantity * this.collateralObject.basePrice;
    this.collateralFormData.totalCollateral = (this.collateralFormData.total * this.collateralObject.pctToBase) / 100.0;
  }

  deleteCollateral(index: number): void {
    this.collateralId = this.collaterals[index].collateralId;
    this.collateralObject = this.collateralAddedDataArray.filter((c: Any) => c.collateralId == this.collateralId)[0];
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
    const reqFirstDate = this.dateFilter(this.date.first, this.df);
    const reqSecondDate = this.dateFilter(this.date.second, this.df);
    const reqThirdDate = this.dateFilter(this.date.third, this.df);
    const reqFourthDate = this.dateFilter(this.date.fourth, this.df);
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: Any) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.dateFilter(c.dueDate, this.df) }));
    }
    if (f.disbursementData.length > 0) {
      for (const i in f.disbursementData) {
        f.disbursementData[i].expectedDisbursementDate = this.dateFilter(f.disbursementData[i].expectedDisbursementDate, this.df);
      }
    }
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: Any) => ({ type: c.type, value: c.value, description: c.description }));
    }
    if (f.syncRepaymentsWithMeeting) {
      f.calendarId = this.loanaccountinfo.calendarOptions[0].id;
      this.syncRepaymentsWithMeeting = f.syncRepaymentsWithMeeting;
    }
    delete f.syncRepaymentsWithMeeting;
    f.interestChargedFromDate = reqThirdDate;
    f.repaymentsStartingFromDate = reqFourthDate;
    f.locale = this.localeCode;
    f.dateFormat = this.df;
    f.loanType = this.inparams.templateType;
    f.expectedDisbursementDate = reqSecondDate;
    f.submittedOnDate = reqFirstDate;
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    this.resourceFactory.loanResource.save({ command: 'calculateLoanSchedule' }, f).subscribe((data: Any) => {
      this.repaymentscheduleinfo = data;
      this.previewRepayment = true;
      f.syncRepaymentsWithMeeting = this.syncRepaymentsWithMeeting;
    });
  }

  fieldType(type: Any): string {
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
    const reqFirstDate = this.dateFilter(this.date.first, this.df);
    const reqSecondDate = this.dateFilter(this.date.second, this.df);
    const reqThirdDate = this.dateFilter(this.date.third, this.df);
    const reqFourthDate = this.dateFilter(this.date.fourth, this.df);
    if (this.charges.length > 0) {
      f.charges = this.charges.map((c: Any) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.dateFilter(c.dueDate, this.df) }));
    }
    if (f.disbursementData.length > 0) {
      for (const i in f.disbursementData) {
        f.disbursementData[i].expectedDisbursementDate = this.dateFilter(f.disbursementData[i].expectedDisbursementDate, this.df);
      }
    }
    if (this.collaterals.length > 0) {
      f.collateral = this.collaterals.map((c: Any) => ({ clientCollateralId: c.collateralId, quantity: c.quantity * 1.0 }));
    }
    if (f.syncRepaymentsWithMeeting) {
      f.calendarId = this.loanaccountinfo.calendarOptions[0].id;
    }
    delete f.syncRepaymentsWithMeeting;
    f.interestChargedFromDate = reqThirdDate;
    f.repaymentsStartingFromDate = reqFourthDate;
    f.locale = this.localeCode;
    f.dateFormat = this.df;
    f.loanType = this.inparams.templateType;
    f.expectedDisbursementDate = reqSecondDate;
    f.submittedOnDate = reqFirstDate;
    f.createStandingInstructionAtDisbursement = f.createStandingInstructionAtDisbursement;
    if (this.date.recalculationRestFrequencyDate) {
      f.recalculationRestFrequencyDate = this.dateFilter(this.date.recalculationRestFrequencyDate, this.df);
    }
    if (this.date.recalculationCompoundingFrequencyDate) {
      f.recalculationCompoundingFrequencyDate = this.dateFilter(this.date.recalculationCompoundingFrequencyDate, this.df);
    }
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    if (this.datatables !== undefined && this.datatables.length > 0) {
      this.datatables.forEach((datatable: Any, index: number) => {
        this.columnHeaders = datatable.columnHeaderData;
        this.columnHeaders.forEach((_c: Any, i: number) => {
          this.dateFormat = this.df + ' ' + this.tf;
          const col = this.columnHeaders[i];
          const val = this.formDat.datatables[index].data[col.columnName];
          if (col.columnDisplayType == 'DATE') {
            if (val !== undefined) {
              f.datatables[index].data[col.columnName] = this.dateFilter(val, this.dateFormat);
              f.datatables[index].data.dateFormat = this.dateFormat;
            }
          } else if (col.columnDisplayType == 'DATETIME') {
            if (val.date !== undefined && val.time !== undefined) {
              f.datatables[index].data[col.columnName] = this.dateFilter(val.date, this.df) + ' ' + this.dateFilter(val.time, this.tf);
              f.datatables[index].data.dateFormat = this.dateFormat;
            }
          }
        });
      });
    } else {
      delete f.datatables;
    }
    // loanResource.save(formData): a single object is the request body
    this.resourceFactory.loanResource.save(null, f).subscribe((data: Any) => this.location.path('/viewloanaccount/' + data.loanId));
  }

  cancel(): void {
    if (this.groupId) {
      this.location.path('/viewgroup/' + this.groupId);
    } else if (this.clientId) {
      this.location.path('/viewclient/' + this.clientId);
    }
  }
}

/** `_.isEmpty`. */
function isEmpty(value: Any): boolean {
  if (value == null) return true;
  if (Array.isArray(value) || typeof value === 'string') return value.length === 0;
  return Object.keys(value).length === 0;
}
