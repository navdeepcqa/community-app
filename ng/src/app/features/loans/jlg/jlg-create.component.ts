import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import {
  BatchRequest,
  BatchResponse,
  DataTableColumn,
  DataTableEntry,
  DynamicJson,
  EnumOption,
  JlgCharge,
  JlgClient,
  JlgGroup,
  LoanDataTable,
  NamedOption,
} from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/newjlgloanaccount/:groupId` (S6-R004). Port of newjlgloanaccount.html + NewJLGLoanAccAppController.js (bulk JLG applications as one batch request). */
@Component({
  selector: 'mifos-jlg-loan-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './jlg-create.component.html',
})
export class JlgLoanCreateComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() groupId?: string;
  response: { success: BatchResponse[]; failed: BatchResponse[] } = { success: [], failed: [] };
  group: DynamicJson = { selectedclients: [] };
  staffInSelectedOfficeOnly = true;
  requestIdentifier = 'clientId';
  inparams: { resourceType: string; templateType: string; lendingStrategy: number; groupId?: string; productId?: number } = {
    resourceType: 'template',
    templateType: 'jlgbulk',
    lendingStrategy: 300,
  };
  selectedProduct: DynamicJson = {};
  loanApplicationCommonData: { submittedOnDate?: Date; expectedDisbursementDate?: Date; syncDisbursementWithMeeting?: boolean; fundId?: number; loanOfficerId?: number } = { submittedOnDate: new Date(), expectedDisbursementDate: new Date(), syncDisbursementWithMeeting: true };
  datatables: LoanDataTable[] | undefined = [];
  noOfTabs = 1;
  step = '-';
  formData: { datatables?: DataTableEntry[] } = { datatables: [] };
  formDat: { datatables: DataTableEntry[] } = { datatables: [] };
  tf = 'HH:mm';
  tempDataTables: LoanDataTable[] = [];
  isAllClientSelected = false;
  products!: NamedOption[];
  productDetails: DynamicJson;
  loanOfficers!: NamedOption[];
  funds!: NamedOption[];
  caledars: DynamicJson;
  loanPurposes!: NamedOption[];
  termFrequency: number | undefined;
  termPeriodFrequencyType: EnumOption | undefined;
  reverse: boolean | undefined;
  columnHeaders: DataTableColumn[] = [];
  dateFormat: string | undefined;
  batchRequests: BatchRequest[] = [];
  /** `newjlgloanaccountform` is not a form name in the legacy view (the form is `newjlgloanform`), so its messages never show. */
  newjlgloanaccountform: DynamicJson = undefined;

  ngOnInit(): void {
    this.group.id = this.groupId;
    if (this.group.id) {
      this.inparams.groupId = this.group.id;
    }
    this.api.loanGet(this.inparams).subscribe((data) => {
      this.products = data.productOptions!;
      this.datatables = data.datatables;
      if (data.group) {
        this.group.name = data.group.name;
      }
      this.handleDatatables(this.datatables);
    });
  }

  loanProductChange(loanProductId: number): void {
    this.tempDataTables = this.datatables === undefined ? [] : this.datatables;
    this.inparams.productId = loanProductId;
    this.api.loanGet<DynamicJson>(this.inparams).subscribe((data) => {
      this.productDetails = data.product;
      console.log('scope', this.productDetails);
      this.group.clients = data.group.clientMembers.map((client: JlgClient) => {
        client.principal = data.product.principal;
        client.charges = data.product.charges.map((charge: JlgCharge) => {
          charge.isDeleted = false;
          return { ...charge };
        });
        return client;
      });
      this.loanOfficers = data.loanOfficerOptions;
      this.funds = data.fundOptions;
      this.caledars = data.calendarOptions;
      this.loanPurposes = data.loanPurposeOptions;
      this.termFrequency = data.termFrequency;
      this.termPeriodFrequencyType = data.termPeriodFrequencyType;
      this.datatables = data.datatables;
      this.handleDatatables(this.datatables);
    });
  }

  handleDatatables(datatables: LoanDataTable[] | undefined | null): void {
    if (datatables !== undefined && datatables !== null && datatables.length > 0) {
      this.formData.datatables = [];
      this.formDat.datatables = [];
      this.noOfTabs = datatables.length + 1;
      datatables.forEach((datatable, index) => {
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
    if (colName == 'id') {
      columnHeaderData.splice(0, 1);
    }
    colName = columnHeaderData[0].columnName;
    if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
      columnHeaderData.splice(0, 1);
    }
  }

  fieldType(type: string | undefined): string {
    if (!type) return '';
    if (type == 'CODELOOKUP' || type == 'CODEVALUE') return 'SELECT';
    if (type == 'DATE') return 'DATE';
    if (type == 'DATETIME') return 'DATETIME';
    if (type == 'BOOLEAN') return 'BOOLEAN';
    return 'TEXT';
  }

  toggleCharge(clientIndex: number, chargeIndex: number): void {
    const charge = this.group.clients![clientIndex].charges![chargeIndex];
    charge.isDeleted = !charge.isDeleted;
  }

  checkerInboxAllCheckBoxesClicked(): void {
    this.isAllClientSelected = !this.isAllClientSelected;
    if (this.group.clients !== undefined) {
      for (const i in this.group.clients) {
        this.group.clients[i].isSelected = this.isAllClientSelected;
      }
    }
  }

  checkerInboxAllCheckBoxesMet(): boolean | undefined {
    if (this.group.clients !== undefined) {
      let count = 0;
      for (const i in this.group.clients) {
        if (this.group.clients[i].isSelected) {
          count++;
        }
      }
      this.isAllClientSelected = this.group.clients.length == count;
      return this.isAllClientSelected;
    }
    return undefined;
  }

  submit(): void {
    if (this.datatables !== undefined && this.datatables !== null && this.datatables.length > 0) {
      this.datatables.forEach((datatable, index) => {
        this.columnHeaders = datatable.columnHeaderData;
        this.columnHeaders.forEach((_c, i) => {
          this.dateFormat = this.fmt.dateFormat + ' ' + this.tf;
          const col = this.columnHeaders[i];
          const val = this.formDat.datatables[index].data[col.columnName];
          if (col.columnDisplayType == 'DATE') {
            if (val !== undefined) {
              this.formData.datatables![index].data[col.columnName] = this.fmt.dateOrValue(val, this.dateFormat);
              this.formData.datatables![index].data['dateFormat'] = this.dateFormat;
            }
          } else if (col.columnDisplayType == 'DATETIME') {
            if (val.date !== undefined && val.time !== undefined) {
              this.formData.datatables![index].data[col.columnName] = this.fmt.dateOrValue(val.date, this.fmt.dateFormat) + ' ' + this.fmt.dateOrValue(val.time, this.tf);
              this.formData.datatables![index].data['dateFormat'] = this.dateFormat;
            }
          }
        });
      });
    } else {
      delete this.formData.datatables;
    }
    this.batchRequests = [];
    const pd = this.productDetails;
    const clients = this.group.clients ?? [];
    for (const i in clients) {
      const client = clients[Number(i)];
      if (!client.isSelected) continue;
      const loanApplication: DynamicJson = {
        locale: this.fmt.localeCode,
        dateFormat: this.fmt.dateFormat,
        groupId: this.group.id,
        clientId: client.id,
      };
      if (this.caledars) {
        loanApplication.calendarId = this.caledars[0].id;
      }
      Object.assign(loanApplication, {
        loanType: 'jlg',
        productId: pd.id,
        fundId: this.loanApplicationCommonData.fundId,
        numberOfRepayments: pd.numberOfRepayments,
        repaymentEvery: pd.repaymentEvery,
        repaymentFrequencyType: pd.repaymentFrequencyType.id,
        interestRatePerPeriod: pd.interestRatePerPeriod,
        amortizationType: pd.amortizationType.id,
        interestType: pd.interestType.id,
        interestCalculationPeriodType: pd.interestCalculationPeriodType.id,
        inArrearsTolerance: pd.inArrearsTolerance,
        graceOnPrincipalPayment: pd.graceOnPrincipalPayment,
        graceOnInterestPayment: pd.graceOnInterestPayment,
        transactionProcessingStrategyId: pd.transactionProcessingStrategyId,
        loanTermFrequency: this.termFrequency,
        loanTermFrequencyType: this.termPeriodFrequencyType!.id,
        loanPurposeId: client.loanPurposeId,
        loanOfficerId: this.loanApplicationCommonData.loanOfficerId,
        principal: client.principal,
        expectedDisbursementDate: this.fmt.dateOrValue(this.loanApplicationCommonData.expectedDisbursementDate, this.fmt.dateFormat),
        submittedOnDate: this.fmt.dateOrValue(this.loanApplicationCommonData.submittedOnDate, this.fmt.dateFormat),
        syncDisbursementWithMeeting: this.loanApplicationCommonData.syncDisbursementWithMeeting,
        charges: [],
      });
      for (const c of client.charges ?? []) {
        if (!c.isDeleted && c.chargeTimeType!.code != 'chargeTimeType.overdueInstallment') {
          loanApplication.charges.push({ amount: c.amount, chargeId: c.id });
        }
      }
      if (this.formData.datatables !== undefined && this.formData.datatables.length > 0) {
        loanApplication.datatables = this.formData.datatables;
      }
      this.batchRequests.push({ requestId: i, relativeUrl: 'loans', method: 'POST', body: JSON.stringify(loanApplication) });
    }
    this.api.batch(null, this.batchRequests).subscribe((data) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].statusCode == 200) this.response.success.push(data[i]);
        else this.response.failed.push(data[i]);
      }
      if (this.response.failed.length === 0) {
        this.nav.navigate('/viewgroup/' + this.group.id);
      }
    });
  }

  cancel(): void {
    if (this.group.id) {
      this.nav.navigate('/viewgroup/' + this.group.id);
    }
  }
}
