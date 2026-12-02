import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/newglimaccount/:groupId` (S6-R005). Port of newglimaccount.html + NewGLIMAccountController.js (GLIM applications as one enclosing-transaction batch). */
@Component({
  selector: 'mifos-glim-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './glim-create.component.html',
})
export class GlimCreateComponent extends LegacyScreen implements OnInit {
  newloanaccountform: Any;
  strict: Any;
  @Input() groupId?: string;
  @Input() clientId?: string;
  response: Any = { success: [], failed: [] };
  group: Any = { selectedclients: [] };
  staffInSelectedOfficeOnly = true;
  requestIdentifier = 'clientId';
  inparams: Any = { resourceType: 'template', templateType: 'jlgbulk', lendingStrategy: 300 };
  selectedProduct: Any = {};
  loanApplicationCommonData: Any = { submittedOnDate: new Date(), expectedDisbursementDate: new Date(), syncDisbursementWithMeeting: false };
  datatables: Any = [];
  noOfTabs = 1;
  step = '-';
  formData: Any = { datatables: [] };
  formDat: Any = { datatables: [] };
  tf = 'HH:mm';
  tempDataTables: Any = [];
  isAllClientSelected = false;
  gsimAccounts: Any = [];
  /** `track by gsimAccount.gsimId`, which AngularJS evaluates on the selected value (an id): never matches. */
  readonly gsimTrackBy = (value: Any): Any => value?.gsimId;
  gsimAccountId = 0;
  date: Any = {};
  chargeFormData: Any = {};
  charges: Any = [];
  collaterals: Any = [];
  products: Any;
  clientName: Any;
  groupName: Any;
  productDetails: Any;
  loanaccountinfo: Any;
  loanOfficers: Any;
  funds: Any;
  loanPurposes: Any;
  collateralOptions: Any;
  previewRepayment: Any;
  multiDisburseLoan: Any;
  caledars: Any;
  centerEntity: Any;
  reverse: Any;
  columnHeaders: Any;
  dateFormat: Any;
  batchRequests: Any[] = [];
  restrictDate: Any = undefined;
  minDate: Any = undefined;
  newjlgloanaccountform: Any = undefined;

  ngOnInit(): void {
    this.group.id = this.groupId;
    if (this.group.id) {
      this.inparams.groupId = this.group.id;
    }
    this.resourceFactory.loanResource.get(this.inparams).subscribe((data: Any) => {
      this.products = data.productOptions;
      this.datatables = data.datatables;
      if (data.clientName) this.clientName = data.clientName;
      if (data.group) this.groupName = data.group.name;
      this.handleDatatables(this.datatables);
    });
    this.resourceFactory.groupGSIMAccountResource.get({ groupId: this.groupId }).subscribe((data: Any) => (this.gsimAccounts = data));
  }

  loanProductChange(loanProductId: Any): void {
    this.tempDataTables = this.datatables === undefined ? [] : this.datatables;
    this.inparams.productId = loanProductId;
    this.resourceFactory.loanResource.get(this.inparams).subscribe((data: Any) => {
      this.productDetails = data.product;
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
      this.datatables = data.datatables;
      this.handleDatatables(this.datatables);
      this.loanOfficers = data.loanOfficerOptions;
      this.funds = data.fundOptions;
      this.loanPurposes = data.loanPurposeOptions;
      this.group.clients = data.group.clientMembers.map((client: Any) => {
        client.principal = data.product.principal;
        client.charges = data.product.charges.map((charge: Any) => {
          charge.isDeleted = false;
          return { ...charge };
        });
        return client;
      });
    });
    this.resourceFactory.loanResource
      .get({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data: Any) => (this.collateralOptions = data.loanCollateralOptions || []));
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
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType.id;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.amortizationType = info.amortizationType.id;
    f.interestType = info.interestType.id;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType.id;
    f.allowPartialPeriodInterestCalcualtion = info.allowPartialPeriodInterestCalcualtion;
    f.inArrearsTolerance = info.inArrearsTolerance;
    f.graceOnPrincipalPayment = info.graceOnPrincipalPayment;
    f.graceOnInterestPayment = info.graceOnInterestPayment;
    f.graceOnArrearsAgeing = info.graceOnArrearsAgeing;
    f.transactionProcessingStrategyId = info.transactionProcessingStrategyId;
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

  /** `ng-change="change(gsimAccountId)"`: not defined by the legacy controller (no-op). */
  change(_v?: Any): void {
    /* no-op */
  }

  handleDatatables(datatables: Any): void {
    if (datatables !== undefined && datatables !== null && datatables.length > 0) {
      this.formData.datatables = [];
      this.formDat.datatables = [];
      this.noOfTabs = datatables.length + 1;
      datatables.forEach((datatable: Any, index: number) => {
        this.updateColumnHeaders(datatable.columnHeaderData);
        datatable.columnHeaderData.forEach((_c: Any, i: number) => {
          if (!this.formDat.datatables[index] || !Object.keys(this.formDat.datatables[index]).length) {
            this.formDat.datatables[index] = { data: {} };
          }
          if (!this.formData.datatables[index] || !Object.keys(this.formData.datatables[index]).length) {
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
    if (colName == 'id') columnHeaderData.splice(0, 1);
    colName = columnHeaderData[0].columnName;
    if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) columnHeaderData.splice(0, 1);
  }

  fieldType(type: Any): string {
    if (!type) return '';
    if (type == 'CODELOOKUP' || type == 'CODEVALUE') return 'SELECT';
    if (type == 'DATE') return 'DATE';
    if (type == 'DATETIME') return 'DATETIME';
    if (type == 'BOOLEAN') return 'BOOLEAN';
    return 'TEXT';
  }

  checkerInboxAllCheckBoxesClicked(): void {
    this.isAllClientSelected = !this.isAllClientSelected;
    if (this.group.clients !== undefined) {
      for (const i in this.group.clients) this.group.clients[i].isSelected = this.isAllClientSelected;
    }
  }

  checkerInboxAllCheckBoxesMet(): Any {
    if (this.group.clients !== undefined) {
      let count = 0;
      for (const i in this.group.clients) if (this.group.clients[i].isSelected) count++;
      this.isAllClientSelected = this.group.clients.length == count;
      return this.isAllClientSelected;
    }
    return undefined;
  }

  submit(): void {
    const f = this.formData;
    if (this.datatables !== undefined && this.datatables !== null && this.datatables.length > 0) {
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
    this.batchRequests = [];
    let totalLoan = 0;
    for (const i in this.group.clients) {
      if (this.group.clients[i].isSelected) totalLoan += parseFloat(this.group.clients[i].principal);
    }
    const charges = this.charges.map((c: Any) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.dateFilter(c.dueDate, this.df) }));
    console.log('gsim id' + f.gsimAccountId);
    let child = 0;
    const reqThirdDate = this.dateFilter(this.date.third, this.df);
    const reqFourthDate = this.dateFilter(this.date.fourth, this.df);
    let applicationCount = 0;
    for (const i in this.group.clients) if (this.group.clients[i].isSelected) applicationCount++;
    const applicationId = Math.floor(Math.random() * 9999999999 + 1);
    const pd = this.productDetails;
    for (const i in this.group.clients) {
      const client = this.group.clients[i];
      if (!client.isSelected) continue;
      const loanApplication: Any = { charges, locale: this.localeCode, dateFormat: this.df, groupId: this.group.id, clientId: client.id };
      if (this.caledars) loanApplication.calendarId = this.caledars[0].id;
      Object.assign(loanApplication, {
        loanType: 'glim',
        productId: pd.id,
        fundId: this.loanApplicationCommonData.fundId,
        numberOfRepayments: f.numberOfRepayments,
        repaymentEvery: f.repaymentEvery,
        repaymentFrequencyType: f.repaymentFrequencyType,
        repaymentsStartingFromDate: reqFourthDate,
        interestChargedFromDate: reqThirdDate,
        interestRatePerPeriod: f.interestRatePerPeriod,
        amortizationType: pd.amortizationType.id,
        interestType: f.interestType,
        interestCalculationPeriodType: pd.interestCalculationPeriodType.id,
        inArrearsTolerance: pd.inArrearsTolerance,
        graceOnPrincipalPayment: pd.graceOnPrincipalPayment,
        graceOnInterestPayment: pd.graceOnInterestPayment,
        transactionProcessingStrategyId: pd.transactionProcessingStrategyId,
        loanTermFrequency: f.loanTermFrequency,
        loanTermFrequencyType: f.loanTermFrequencyType,
        loanPurposeId: client.loanPurposeId,
        loanOfficerId: this.loanApplicationCommonData.loanOfficerId,
        principal: client.principal,
      });
      if (child == 0) {
        loanApplication.totalLoan = totalLoan;
        loanApplication.isParentAccount = true;
      }
      loanApplication.expectedDisbursementDate = this.dateFilter(this.loanApplicationCommonData.expectedDisbursementDate, this.df);
      loanApplication.submittedOnDate = this.dateFilter(this.loanApplicationCommonData.submittedOnDate, this.df);
      loanApplication.syncDisbursementWithMeeting = this.loanApplicationCommonData.syncDisbursementWithMeeting;
      loanApplication.lastApplication = false;
      loanApplication.applicationId = applicationId;
      loanApplication.linkAccountId = f.gsimAccountId;
      console.log('formData.gsimAccountId : ' + f.gsimAccountId);
      if (f.datatables !== undefined && f.datatables.length > 0) loanApplication.datatables = f.datatables;
      child = child + 1;
      if (child == applicationCount) loanApplication.lastApplication = true;
      this.batchRequests.push({ requestId: i, relativeUrl: 'loans', method: 'POST', body: JSON.stringify(loanApplication) });
    }
    this.resourceFactory.batchResource.post({ enclosingTransaction: true }, this.batchRequests).subscribe((data: Any) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].statusCode == 200) this.response.success.push(data[i]);
        else this.response.failed.push(data[i]);
      }
      if (this.response.failed.length === 0) this.location.path('/viewgroup/' + this.group.id);
    });
  }

  cancel(): void {
    if (this.clientId) {
      this.location.path('/viewclient/' + this.clientId);
    } else if (this.centerEntity) {
      this.location.path('/viewcenter/' + this.groupId);
    }
    if (this.group.id) {
      this.location.path('/viewgroup/' + this.group.id);
    }
  }
}
