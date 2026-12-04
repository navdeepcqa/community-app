import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import {
  BatchRequest,
  BatchResponse,
  DataTableColumn,
  DataTableEntry,
  DynamicJson,
  FormCharge,
  FormCollateral,
  GsimAccount,
  JlgCharge,
  JlgClient,
  JlgGroup,
  LoanApplicationForm,
  LoanDataTable,
  LoanFormDates,
  LoanTemplate,
  NamedOption,
} from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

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
export class GlimCreateComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  newloanaccountform: DynamicJson;
  strict: boolean | undefined;
  @Input() groupId?: string;
  @Input() clientId?: string;
  /** Batch results; the shared legacy template also reads `response.uiDisplayConfigurations` (never set here). */
  response: { success: BatchResponse[]; failed: BatchResponse[]; uiDisplayConfigurations?: DynamicJson } = { success: [], failed: [] };
  group: DynamicJson = { selectedclients: [] };
  staffInSelectedOfficeOnly = true;
  requestIdentifier = 'clientId';
  inparams: { resourceType: string; templateType: string; lendingStrategy: number; groupId?: string; productId?: number } = {
    resourceType: 'template',
    templateType: 'jlgbulk',
    lendingStrategy: 300,
  };
  selectedProduct: DynamicJson = {};
  loanApplicationCommonData: { submittedOnDate?: Date; expectedDisbursementDate?: Date; syncDisbursementWithMeeting?: boolean; fundId?: number; loanOfficerId?: number } = { submittedOnDate: new Date(), expectedDisbursementDate: new Date(), syncDisbursementWithMeeting: false };
  datatables: DynamicJson = [];
  noOfTabs = 1;
  step = '-';
  formData: DynamicJson = { datatables: [] };
  formDat: { datatables: DataTableEntry[] } = { datatables: [] };
  tf = 'HH:mm';
  tempDataTables: LoanDataTable[] = [];
  isAllClientSelected = false;
  gsimAccounts: DynamicJson = [];
  gsimAccountId = 0;
  date: LoanFormDates = {};
  chargeFormData: { chargeId?: number } = {};
  charges: DynamicJson = [];
  collaterals: FormCollateral[] = [];
  products!: NamedOption[];
  clientName: string | undefined;
  groupName: string | undefined;
  productDetails: DynamicJson;
  loanaccountinfo: DynamicJson;
  loanOfficers!: NamedOption[];
  funds!: NamedOption[];
  loanPurposes!: NamedOption[];
  collateralOptions!: NamedOption[];
  previewRepayment: boolean | undefined;
  multiDisburseLoan: boolean | undefined;
  caledars: DynamicJson;
  centerEntity: unknown;
  reverse: boolean | undefined;
  columnHeaders: DataTableColumn[] = [];
  dateFormat: string | undefined;
  batchRequests: BatchRequest[] = [];
  restrictDate: Date | undefined = undefined;
  minDate: Date | undefined = undefined;
  newjlgloanaccountform: DynamicJson = undefined;

  ngOnInit(): void {
    this.group.id = this.groupId;
    if (this.group.id) {
      this.inparams.groupId = this.group.id;
    }
    this.api.loanGet(this.inparams).subscribe((data) => {
      this.products = data.productOptions!;
      this.datatables = data.datatables;
      if (data.clientName) this.clientName = data.clientName;
      if (data.group) this.groupName = data.group.name;
      this.handleDatatables(this.datatables);
    });
    this.api.groupGsimAccounts({ groupId: this.groupId }).subscribe((data) => (this.gsimAccounts = data));
  }

  loanProductChange(loanProductId: number): void {
    this.tempDataTables = this.datatables === undefined ? [] : this.datatables;
    this.inparams.productId = loanProductId;
    this.api.loanGet<DynamicJson>(this.inparams).subscribe((data) => {
      this.productDetails = data.product;
      this.loanaccountinfo = data;
      this.previewClientLoanAccInfo();
      this.datatables = data.datatables;
      this.handleDatatables(this.datatables);
      this.loanOfficers = data.loanOfficerOptions;
      this.funds = data.fundOptions;
      this.loanPurposes = data.loanPurposeOptions;
      this.group.clients = data.group.clientMembers.map((client: JlgClient) => {
        client.principal = data.product.principal;
        client.charges = data.product.charges.map((charge: JlgCharge) => {
          charge.isDeleted = false;
          return { ...charge };
        });
        return client;
      });
    });
    this.api.loanGet({ resourceType: 'template', templateType: 'collateral', productId: loanProductId, fields: 'id,loanCollateralOptions' })
      .subscribe((data) => (this.collateralOptions = data.loanCollateralOptions || []));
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
    f.numberOfRepayments = info.numberOfRepayments;
    f.repaymentEvery = info.repaymentEvery;
    f.repaymentFrequencyType = info.repaymentFrequencyType!.id;
    f.interestRatePerPeriod = info.interestRatePerPeriod;
    f.amortizationType = info.amortizationType!.id;
    f.interestType = info.interestType!.id;
    f.interestCalculationPeriodType = info.interestCalculationPeriodType!.id;
    f.allowPartialPeriodInterestCalcualtion = info.allowPartialPeriodInterestCalcualtion;
    f.inArrearsTolerance = info.inArrearsTolerance;
    f.graceOnPrincipalPayment = info.graceOnPrincipalPayment;
    f.graceOnInterestPayment = info.graceOnInterestPayment;
    f.graceOnArrearsAgeing = info.graceOnArrearsAgeing;
    f.transactionProcessingStrategyId = info.transactionProcessingStrategyId;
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

  /** `ng-change="change(gsimAccountId)"`: not defined by the legacy controller (no-op). */
  change(_v?: unknown): void {
    /* no-op */
  }

  handleDatatables(datatables: LoanDataTable[] | undefined | null): void {
    if (datatables !== undefined && datatables !== null && datatables.length > 0) {
      this.formData.datatables = [];
      this.formDat.datatables = [];
      this.noOfTabs = datatables.length + 1;
      datatables.forEach((datatable: LoanDataTable, index: number) => {
        this.updateColumnHeaders(datatable.columnHeaderData);
        datatable.columnHeaderData.forEach((_c, i) => {
          if (!this.formDat.datatables[index] || !Object.keys(this.formDat.datatables[index]).length) {
            this.formDat.datatables[index] = { data: {} };
          }
          if (!this.formData.datatables![index] || !Object.keys(this.formData.datatables![index]).length) {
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
    if (colName == 'id') columnHeaderData.splice(0, 1);
    colName = columnHeaderData[0].columnName;
    if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) columnHeaderData.splice(0, 1);
  }

  fieldType(type: string | undefined): string {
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

  checkerInboxAllCheckBoxesMet(): boolean | undefined {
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
    this.batchRequests = [];
    let totalLoan = 0;
    const clients = this.group.clients ?? [];
    for (const i in clients) {
      if (clients[i].isSelected) totalLoan += parseFloat(clients[i].principal as unknown as string);
    }
    const charges = this.charges.map((c: FormCharge) => ({ chargeId: c.chargeId, amount: c.amount, dueDate: this.fmt.dateOrValue(c.dueDate, this.fmt.dateFormat) }));
    console.log('gsim id' + f.gsimAccountId);
    let child = 0;
    const reqThirdDate = this.fmt.dateOrValue(this.date.third, this.fmt.dateFormat);
    const reqFourthDate = this.fmt.dateOrValue(this.date.fourth, this.fmt.dateFormat);
    let applicationCount = 0;
    for (const i in clients) if (clients[i].isSelected) applicationCount++;
    const applicationId = Math.floor(Math.random() * 9999999999 + 1);
    const pd = this.productDetails;
    for (const i in clients) {
      const client = clients[Number(i)];
      if (!client.isSelected) continue;
      const loanApplication: DynamicJson = { charges, locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat, groupId: this.group.id, clientId: client.id };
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
      loanApplication.expectedDisbursementDate = this.fmt.dateOrValue(this.loanApplicationCommonData.expectedDisbursementDate, this.fmt.dateFormat);
      loanApplication.submittedOnDate = this.fmt.dateOrValue(this.loanApplicationCommonData.submittedOnDate, this.fmt.dateFormat);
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
    this.api.batch({ enclosingTransaction: true }, this.batchRequests).subscribe((data) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].statusCode == 200) this.response.success.push(data[i]);
        else this.response.failed.push(data[i]);
      }
      if (this.response.failed.length === 0) this.nav.navigate('/viewgroup/' + this.group.id);
    });
  }

  cancel(): void {
    if (this.clientId) {
      this.nav.navigate('/viewclient/' + this.clientId);
    } else if (this.centerEntity) {
      this.nav.navigate('/viewcenter/' + this.groupId);
    }
    if (this.group.id) {
      this.nav.navigate('/viewgroup/' + this.group.id);
    }
  }
}
