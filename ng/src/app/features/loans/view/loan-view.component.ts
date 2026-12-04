import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { API_VERSION_PATH, apiHost } from '../../../core/api-config';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { legacyPaginate } from '../../admin-system/legacy-paginator';

type LegacyPaginator = ReturnType<typeof legacyPaginate>;
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import {
  DataTableDetails,
  DataTableInfo,
  DialogContext,
  LoanAccount,
  LoanButtons,
  LoanCharge,
  LoanDocument,
  LoanNote,
  StandingInstructionPage,
  StandingInstructionTemplate,
  CreditBureauProductConfig,
  DisbursementDetail,
  toDate,
} from '../loans.models';
import { LoanContext } from '../common/loan-context';
import { LOANS_IMPORTS } from '../loans-imports';
import { LOAN_ACTION_ROUTES, loanButtons } from './loan-buttons';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/viewloanaccount/:id` (S6-R006). Port of viewloanaccountdetails.html + ViewLoanDetailsController.js. */
@Component({
  selector: 'mifos-loan-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  // the legacy view uses the obsolete <center> element
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './loan-view.component.html',
})
export class LoanViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly delChargeTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_delcharge');
  private readonly delInstructionTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_delInstruction');
  private readonly context = inject(LoanContext);

  loandocuments: DynamicJson = [];
  report = false;
  hidePentahoReport = true;
  formData: { note?: string; outputType?: string } = {};
  date: { payDate?: Date; fromDate?: Date; toDate?: Date } = { payDate: new Date() };
  hideAccrualTransactions = false;
  isHideAccrualsCheckboxChecked = true;
  // `[]` until the loan arrives, like the legacy scope (template reads `loandetails.x`)
  loandetails: DynamicJson = [] as unknown as LoanAccount;
  productId: number | undefined;
  recalculateInterest: boolean | undefined;
  isWaived: boolean | undefined;
  status: string | undefined;
  chargeAction: boolean | undefined;
  decimals: number | undefined;
  charges: DynamicJson;
  chargeTableShow: boolean | undefined;
  choice: boolean | undefined;
  buttons: LoanButtons | undefined;
  standinginstruction: StandingInstructionTemplate | undefined;
  cblpstatuses: CreditBureauProductConfig | undefined;
  cblpstatusactive: boolean | undefined;
  cbIsCreditCheckMandatory: boolean | undefined;
  displayResults: boolean | undefined;
  instructions: LegacyPaginator | undefined;
  isCollapsed: boolean | undefined;
  loanNotes!: LoanNote[];
  predicate: string | undefined;
  reverse: boolean | undefined;
  loandatatables: DataTableInfo[] | undefined;
  datatabledetails: DataTableDetails | undefined;
  showDataTableAddButton: boolean | undefined;
  showDataTableEditButton: boolean | undefined;
  singleRow: { key: string; value: unknown }[] = [];
  printbtn: boolean | undefined;
  viewReport: boolean | undefined;
  viewLoanReport: boolean | undefined;
  viewTransactionReport: boolean | undefined;
  baseURL = '';
  startDate: string | undefined;
  endDate: string | undefined;
  viewReportDetails: SafeResourceUrl | null = null;
  preview: boolean | undefined;
  fileUrl: string | undefined;
  fileUrlSafe: SafeResourceUrl | null = null;
  fileType: string | undefined;
  minDate: Date | undefined = undefined;
  restrictDate: Date | undefined = undefined;
  totalDisbursedAmount = 0;
  count = 0;
  transactionSort = { column: 'date', descending: true };

  /** `$rootScope.hostUrl` (API host chosen at start-up). */
  get hostUrl(): string {
    return apiHost().hostUrl;
  }

  ngOnInit(): void {
    this.api.loanAccount({ loanId: this.id, associations: 'all', exclude: 'guarantors,futureSchedule' }).subscribe(
      (data) => {
        this.loandetails = data;
        this.productId = data.loanProductId;
        this.convertDateArrayToObject('date');
        this.recalculateInterest = data.recalculateInterest || true;
        this.isWaived = data.repaymentSchedule!.totalWaived! > 0;
        this.date.fromDate = toDate(data.timeline!.actualDisbursementDate);
        this.date.toDate = new Date();
        this.status = data.status!.value;
        this.chargeAction = data.status!.value == 'Submitted and pending approval' ? true : false;
        this.decimals = data.currency!.decimalPlaces;
        if (data.charges) {
          this.charges = data.charges;
          for (const c of this.charges) {
            c.actionFlag = !!(c.paid || c.waived || c.chargeTimeType!.value == 'Disbursement' || data.status!.value != 'Active');
          }
          this.chargeTableShow = true;
        } else {
          this.chargeTableShow = false;
        }
        if (this.status == 'Submitted and pending approval' || this.status == 'Active' || this.status == 'Approved') {
          this.choice = true;
        }
        this.buttons = loanButtons(data, this.recalculateInterest);

        this.api.standingInstructionTemplate({ fromClientId: data.clientId, fromAccountType: 1, fromAccountId: this.id })
          .subscribe((response) => {
            this.standinginstruction = response;
            this.searchTransaction();
          });
        this.api.creditBureauForProduct({ loanProductId: this.productId }).subscribe((cb) => {
          this.cblpstatuses = cb;
          this.cblpstatusactive = cb.isActive;
          this.cbIsCreditCheckMandatory = cb.isCreditCheckMandatory;
        });
      },
    );
    this.api.loanNotes({ loanId: this.id, resourceType: 'notes' }).subscribe((data) => (this.loanNotes = data));
    this.api.dataTables({ apptable: 'm_loan' }).subscribe((data) => (this.loandatatables = data));
  }

  routeTo(loanId: number | string, transactionId: number | string, transactionTypeId: number): void {
    if (transactionTypeId == 2 || transactionTypeId == 4 || transactionTypeId == 1) {
      this.context.rates = this.loandetails.rates;
      this.nav.navigate('/viewloantrxn/' + loanId + '/trxnId/' + transactionId);
    }
  }

  convertDateArrayToObject(dateFieldName: string): void {
    for (const t of this.loandetails.transactions ?? []) {
      t[dateFieldName] = toDate(t.date as string);
    }
  }

  clickEvent(eventName: string | undefined, accountId: number | string): void {
    eventName = eventName || '';
    if (eventName === 'delete') {
      this.api.loanAccountDelete({ loanId: accountId }, {}).subscribe((data) => {
        let destination = '/viewgroup/' + data.groupId;
        if (data.clientId) destination = '/viewclient/' + data.clientId;
        this.nav.navigate(destination);
      });
      return;
    }
    if (eventName === 'transferFunds') {
      if (this.loandetails.clientId) {
        this.nav.navigate('/accounttransfers/fromloans/' + accountId);
      }
      return;
    }
    const route = LOAN_ACTION_ROUTES[eventName];
    if (route) {
      this.nav.navigate(route(accountId));
    }
  }

  delCharge(id: number): void {
    const ref = this.modal.open(this.delChargeTpl(), {
      $implicit: {
        delete: () =>
          this.api.loanAccountDelete({ loanId: this.id, resourceType: 'charges', chargeId: id }, {}).subscribe(() => {
            ref.close('delete');
            this.nav.reload();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  private fetchFunction = (offset: number, limit: number, callback: (items: StandingInstructionPage) => void): void => {
    const params = {
      offset,
      limit,
      locale: this.fmt.localeCode,
      fromAccountId: this.id,
      fromAccountType: 1,
      clientId: this.loandetails.clientId,
      clientName: this.loandetails.clientName,
      dateFormat: this.fmt.dateFormat,
    };
    this.api.standingInstructions(params).subscribe(callback);
  };

  searchTransaction(): void {
    this.displayResults = true;
    this.instructions = legacyPaginate(this.fetchFunction, 14);
    this.isCollapsed = false;
  }

  deletestandinginstruction(id: number): void {
    const ref = this.modal.open(this.delInstructionTpl(), {
      $implicit: {
        delete: () =>
          this.api.standingInstructionCancel({ standingInstructionId: id }).subscribe(() => {
            this.searchTransaction();
            ref.close('delete');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  saveNote(): void {
    this.api.loanSave({ loanId: this.id, resourceType: 'notes' }, this.formData).subscribe((data) => {
      const today = new Date();
      const temp = { id: data.resourceId, note: this.formData.note, createdByUsername: 'test', createdOn: today };
      this.loanNotes!.push(temp);
      this.formData.note = '';
      this.predicate = '-id';
    });
  }

  getLoanDocuments(): void {
    this.api.loanDocuments({ loanId: this.id }).subscribe((data) => {
      const tenant = apiHost().tenantIdentifier;
      for (const i in data) {
        data[i].docUrl = API_VERSION_PATH + '/loans/' + data[i].parentEntityId + '/documents/' + data[i].id + '/attachment?tenantIdentifier=' + tenant;
        if (data[i].fileName) {
          const f = data[i].fileName.toLowerCase();
          if (f.indexOf('.jpg') != -1 || f.indexOf('.jpeg') != -1 || f.indexOf('.png') != -1) data[i].fileIsImage = true;
        }
        if (data[i].type) {
          if (data[i].type.toLowerCase().indexOf('image') != -1) data[i].fileIsImage = true;
        }
      }
      this.loandocuments = data;
    });
  }

  dataTableChange(datatable: DataTableInfo): void {
    this.api.dataTableDetails({ datatablename: datatable.registeredTableName, entityId: this.id, genericResultSet: 'true' }).subscribe(
      (data) => {
        this.datatabledetails = data;
        console.log(data);
        data.isData = data.data.length > 0 ? true : false;
        data.isMultirow = data.columnHeaders[0].columnName == 'id' ? true : false;
        this.showDataTableAddButton = !data.isData || data.isMultirow;
        this.showDataTableEditButton = data.isData && !data.isMultirow;
        this.singleRow = [];
        for (const i in data.columnHeaders) {
          if (data.columnHeaders[i].columnCode) {
            for (const j in data.columnHeaders[i].columnValues) {
              for (const k in data.data) {
                const value = data.columnHeaders[i].columnValues![Number(j)];
                if (data.data[k].row[Number(i)] == value.id) {
                  data.data[k].row[Number(i)] = value.value;
                }
              }
            }
          }
        }
        if (data.isData) {
          for (const i in data.columnHeaders) {
            if (!data.isMultirow) {
              this.singleRow.push({ key: data.columnHeaders[i].columnName, value: data.data[0].row[Number(i)] });
            }
          }
        }
      },
    );
  }

  export(): void {
    this.report = true;
    this.printbtn = false;
    this.viewReport = false;
    this.viewLoanReport = true;
    this.viewTransactionReport = false;
  }

  viewJournalEntries(): void {
    this.nav.navigate('/searchtransaction/', { loanId: this.loandetails.id });
  }

  viewLoanDetails(): void {
    this.report = false;
    this.hidePentahoReport = true;
    this.viewReport = false;
  }

  viewLoanCollateral(collateralId: number): void {
    this.nav.navigate('/loan/' + this.loandetails.id + '/viewcollateral/' + collateralId, { status: this.loandetails.status!.value });
  }

  viewDataTable(registeredTableName: string, data: { row: unknown[] }): void {
    if (this.datatabledetails!.isMultirow) {
      this.nav.navigate('/viewdatatableentry/' + registeredTableName + '/' + this.loandetails.id + '/' + data.row[0]);
    } else {
      this.nav.navigate('/viewsingledatatableentry/' + registeredTableName + '/' + this.loandetails.id);
    }
  }

  viewLoanChargeDetails(chargeId: number): void {
    this.nav.navigate('/loan/' + this.loandetails.id + '/viewcharge/' + chargeId, { loanstatus: this.loandetails.status!.value });
  }

  private reportUrl(reportName: string): string {
    const tenant = apiHost().tenantIdentifier;
    return (
      this.hostUrl +
      API_VERSION_PATH +
      '/runreports/' +
      encodeURIComponent(reportName) +
      '?output-type=' +
      encodeURIComponent(this.formData.outputType as string) +
      '&tenantIdentifier=' +
      tenant +
      '&locale=' +
      this.fmt.localeCode
    );
  }

  viewprintdetails(): void {
    this.report = true;
    this.viewTransactionReport = false;
    this.viewReport = true;
    this.hidePentahoReport = true;
    this.formData.outputType = 'PDF';
    this.baseURL = this.reportUrl('Client Loan Account Schedule');
    this.startDate = this.fmt.dateOrValue(this.date.fromDate, 'yyyy-MM-dd') as string;
    this.endDate = this.fmt.dateOrValue(this.date.toDate, 'yyyy-MM-dd') as string;
    let reportParams = '';
    reportParams += encodeURIComponent('R_startDate') + '=' + encodeURIComponent(this.startDate) + '&';
    reportParams += encodeURIComponent('R_endDate') + '=' + encodeURIComponent(this.endDate) + '&';
    reportParams += encodeURIComponent('R_selectLoan') + '=' + encodeURIComponent(this.loandetails.accountNo as string);
    if (reportParams > '') {
      this.baseURL += '&' + reportParams;
    }
    this.viewReportDetails = this.sanitizer.bypassSecurityTrustResourceUrl(this.baseURL);
  }

  viewloantransactionreceipts(transactionId: number): void {
    this.report = true;
    this.viewTransactionReport = true;
    this.viewLoanReport = false;
    this.viewReport = true;
    this.hidePentahoReport = true;
    this.formData.outputType = 'PDF';
    this.baseURL = this.reportUrl('Loan Transaction Receipt');
    const reportParams = encodeURIComponent('R_transactionId') + '=' + encodeURIComponent(transactionId);
    if (reportParams > '') {
      this.baseURL += '&' + reportParams;
    }
    this.viewReportDetails = this.sanitizer.bypassSecurityTrustResourceUrl(this.baseURL);
  }

  viewloantransactionjournalentries(id: number): void {
    const transactionId = 'L' + id;
    const d = this.loandetails;
    if (d.clientId != null && d.clientId != '') {
      this.nav.navigate('/viewtransactions/' + transactionId, {
        productName: d.loanProductName,
        loanId: d.id,
        clientId: d.clientId,
        accountNo: d.accountNo,
        clientName: d.clientName,
      });
    } else {
      this.nav.navigate('/viewtransactions/' + transactionId, {
        productName: d.loanProductName,
        loanId: d.id,
        accountNo: d.accountNo,
        groupId: d.group!.id,
        groupName: d.group!.name,
      });
    }
  }

  printReport(): void {
    window.print();
    window.close();
  }

  deleteAll(apptableName: string, entityId: number | string): void {
    this.api.dataTableDelete({ datatablename: apptableName, entityId, genericResultSet: 'true' }, {}).subscribe(() =>
      this.nav.reload(),
    );
  }

  deleteDocument(documentId: number, index: number): void {
    this.api.loanDocumentDelete({ loanId: this.loandetails.id, documentId }, '').subscribe(() => this.loandocuments.splice(index, 1));
  }

  previewDocument(url: string, fileName: string): void {
    this.preview = true;
    this.fileUrl = this.hostUrl + url;
    this.fileUrlSafe = this.sanitizer.bypassSecurityTrustResourceUrl(this.fileUrl);
    if (fileName.toLowerCase().indexOf('.png') != -1) this.fileType = 'image/png';
    else if (fileName.toLowerCase().indexOf('.jpg') != -1 || fileName.toLowerCase().indexOf('.jpeg') != -1) this.fileType = 'image/jpg';
  }

  downloadDocument(_documentId: number): void {
    /* empty in the legacy controller */
  }

  changeTransactionSort(column: string): void {
    const sort = this.transactionSort;
    if (sort.column == column) {
      sort.descending = !sort.descending;
    } else {
      sort.column = column;
      sort.descending = true;
    }
  }

  showEdit(disbursementDetail: DisbursementDetail): boolean {
    return (!disbursementDetail.actualDisbursementDate || disbursementDetail.actualDisbursementDate == null) && this.status == 'Approved';
  }

  showApprovedAmountBasedOnStatus(): boolean {
    return !(this.status == 'Submitted and pending approval' || this.status == 'Withdrawn by applicant' || this.status == 'Rejected');
  }

  showDisbursedAmountBasedOnStatus(): boolean {
    return !(this.status == 'Submitted and pending approval' || this.status == 'Withdrawn by applicant' || this.status == 'Rejected' || this.status == 'Approved');
  }

  checkStatus(): boolean {
    return (
      this.status == 'Active' ||
      this.status == 'Closed (obligations met)' ||
      this.status == 'Overpaid' ||
      this.status == 'Closed (rescheduled)' ||
      this.status == 'Closed (written off)'
    );
  }

  showAddDeleteTrancheButtons(action: string): boolean {
    let ret = true;
    if (
      this.status == 'Closed (obligations met)' ||
      this.status == 'Overpaid' ||
      this.status == 'Closed (rescheduled)' ||
      this.status == 'Closed (written off)' ||
      this.status == 'Submitted and pending approval'
    ) {
      ret = false;
    }
    this.totalDisbursedAmount = 0;
    this.count = 0;
    for (const d of this.loandetails.disbursementDetails ?? []) {
      if (d.actualDisbursementDate != null) {
        this.totalDisbursedAmount += d.principal!;
      } else {
        this.count += 1;
      }
    }
    if (this.totalDisbursedAmount == this.loandetails.approvedPrincipal || ret == false) {
      return false;
    }
    if (this.count == 0 && action == 'deletedisbursedetails') {
      return false;
    }
    return true;
  }
}
