import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { legacyPaginate } from '../../admin-system/legacy-paginator';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';
import { LOAN_ACTION_ROUTES, loanButtons } from './loan-buttons';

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
export class LoanViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly delChargeTpl = viewChild.required<TemplateRef<Any>>('tpl_delcharge');
  private readonly delInstructionTpl = viewChild.required<TemplateRef<Any>>('tpl_delInstruction');

  loandocuments: Any[] = [];
  report = false;
  hidePentahoReport = true;
  formData: Any = {};
  date: Any = { payDate: new Date() };
  hideAccrualTransactions = false;
  isHideAccrualsCheckboxChecked = true;
  loandetails: Any = [];
  productId: Any;
  recalculateInterest: Any;
  isWaived: Any;
  status: Any;
  chargeAction: Any;
  decimals: Any;
  charges: Any;
  chargeTableShow: Any;
  choice: Any;
  buttons: Any;
  standinginstruction: Any;
  cblpstatuses: Any;
  cblpstatusactive: Any;
  cbIsCreditCheckMandatory: Any;
  displayResults: Any;
  instructions: Any;
  isCollapsed: Any;
  loanNotes: Any;
  predicate: Any;
  reverse: Any;
  loandatatables: Any;
  datatabledetails: Any;
  showDataTableAddButton: Any;
  showDataTableEditButton: Any;
  singleRow: Any[] = [];
  printbtn: Any;
  viewReport: Any;
  viewLoanReport: Any;
  viewTransactionReport: Any;
  baseURL = '';
  startDate: Any;
  endDate: Any;
  viewReportDetails: SafeResourceUrl | null = null;
  preview: Any;
  fileUrl: Any;
  fileUrlSafe: SafeResourceUrl | null = null;
  fileType: Any;
  minDate: Any = undefined;
  restrictDate: Any = undefined;
  totalDisbursedAmount = 0;
  count = 0;
  transactionSort = { column: 'date', descending: true };

  /** `$rootScope.hostUrl` (API host chosen at start-up). */
  get hostUrl(): string {
    return this.rootScope<string>('hostUrl') ?? '';
  }

  ngOnInit(): void {
    this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.id, associations: 'all', exclude: 'guarantors,futureSchedule' }).subscribe(
      (data: Any) => {
        this.loandetails = data;
        this.productId = data.loanProductId;
        this.convertDateArrayToObject('date');
        this.recalculateInterest = data.recalculateInterest || true;
        this.isWaived = data.repaymentSchedule.totalWaived > 0;
        this.date.fromDate = new Date(data.timeline.actualDisbursementDate);
        this.date.toDate = new Date();
        this.status = data.status.value;
        this.chargeAction = data.status.value == 'Submitted and pending approval' ? true : false;
        this.decimals = data.currency.decimalPlaces;
        if (data.charges) {
          this.charges = data.charges;
          for (const i in this.charges) {
            const c = this.charges[i];
            c.actionFlag = !!(c.paid || c.waived || c.chargeTimeType.value == 'Disbursement' || data.status.value != 'Active');
          }
          this.chargeTableShow = true;
        } else {
          this.chargeTableShow = false;
        }
        if (this.status == 'Submitted and pending approval' || this.status == 'Active' || this.status == 'Approved') {
          this.choice = true;
        }
        this.buttons = loanButtons(data, this.recalculateInterest);

        this.resourceFactory.standingInstructionTemplateResource
          .get({ fromClientId: data.clientId, fromAccountType: 1, fromAccountId: this.id })
          .subscribe((response: Any) => {
            this.standinginstruction = response;
            this.searchTransaction();
          });
        this.resourceFactory.creditBureauByLoanProductId.get({ loanProductId: this.productId }).subscribe((cb: Any) => {
          this.cblpstatuses = cb;
          this.cblpstatusactive = cb.isActive;
          this.cbIsCreditCheckMandatory = cb.isCreditCheckMandatory;
        });
      },
    );
    this.resourceFactory.loanResource.getAllNotes({ loanId: this.id, resourceType: 'notes' }).subscribe((data: Any) => (this.loanNotes = data));
    this.resourceFactory.DataTablesResource.getAllDataTables({ apptable: 'm_loan' }).subscribe((data: Any) => (this.loandatatables = data));
  }

  routeTo(loanId: Any, transactionId: Any, transactionTypeId: Any): void {
    if (transactionTypeId == 2 || transactionTypeId == 4 || transactionTypeId == 1) {
      const rootScope = this.bridge.get<Any>('$rootScope');
      if (rootScope) {
        rootScope.rates = this.loandetails.rates;
      }
      this.location.path('/viewloantrxn/' + loanId + '/trxnId/' + transactionId);
    }
  }

  convertDateArrayToObject(dateFieldName: string): void {
    for (const i in this.loandetails.transactions) {
      this.loandetails.transactions[i][dateFieldName] = new Date(this.loandetails.transactions[i].date);
    }
  }

  clickEvent(eventName: Any, accountId: Any): void {
    eventName = eventName || '';
    if (eventName === 'delete') {
      this.resourceFactory.LoanAccountResource.delete({ loanId: accountId }, {}).subscribe((data: Any) => {
        let destination = '/viewgroup/' + data.groupId;
        if (data.clientId) destination = '/viewclient/' + data.clientId;
        this.location.path(destination);
      });
      return;
    }
    if (eventName === 'transferFunds') {
      if (this.loandetails.clientId) {
        this.location.path('/accounttransfers/fromloans/' + accountId);
      }
      return;
    }
    const route = LOAN_ACTION_ROUTES[eventName];
    if (route) {
      this.location.path(route(accountId));
    }
  }

  delCharge(id: Any): void {
    const ref = this.modal.open(this.delChargeTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.LoanAccountResource.delete({ loanId: this.id, resourceType: 'charges', chargeId: id }, {}).subscribe(() => {
            ref.close('delete');
            this.bridge.reloadRoute();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  private fetchFunction = (offset: number, limit: number, callback: (items: Any) => void) => {
    const params: Any = {
      offset,
      limit,
      locale: this.localeCode,
      fromAccountId: this.id,
      fromAccountType: 1,
      clientId: this.loandetails.clientId,
      clientName: this.loandetails.clientName,
      dateFormat: this.df,
    };
    this.resourceFactory.standingInstructionResource.search(params).subscribe(callback);
  };

  searchTransaction(): void {
    this.displayResults = true;
    this.instructions = legacyPaginate(this.fetchFunction, 14);
    this.isCollapsed = false;
  }

  deletestandinginstruction(id: Any): void {
    const ref = this.modal.open(this.delInstructionTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.standingInstructionResource.cancel({ standingInstructionId: id }).subscribe(() => {
            this.searchTransaction();
            ref.close('delete');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  saveNote(): void {
    this.resourceFactory.loanResource.save({ loanId: this.id, resourceType: 'notes' }, this.formData).subscribe((data: Any) => {
      const today = new Date();
      const temp = { id: data.resourceId, note: this.formData.note, createdByUsername: 'test', createdOn: today };
      this.loanNotes.push(temp);
      this.formData.note = '';
      this.predicate = '-id';
    });
  }

  getLoanDocuments(): void {
    this.resourceFactory.LoanDocumentResource.getLoanDocuments({ loanId: this.id }).subscribe((data: Any) => {
      const tenant = this.rootScope<string>('tenantIdentifier');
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

  dataTableChange(datatable: Any): void {
    this.resourceFactory.DataTablesResource.getTableDetails({ datatablename: datatable.registeredTableName, entityId: this.id, genericResultSet: 'true' }).subscribe(
      (data: Any) => {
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
                if (data.data[k].row[i] == data.columnHeaders[i].columnValues[j].id) {
                  data.data[k].row[i] = data.columnHeaders[i].columnValues[j].value;
                }
              }
            }
          }
        }
        if (data.isData) {
          for (const i in data.columnHeaders) {
            if (!data.isMultirow) {
              this.singleRow.push({ key: data.columnHeaders[i].columnName, value: data.data[0].row[i] });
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
    this.location.path('/searchtransaction/').search({ loanId: this.loandetails.id });
  }

  viewLoanDetails(): void {
    this.report = false;
    this.hidePentahoReport = true;
    this.viewReport = false;
  }

  viewLoanCollateral(collateralId: Any): void {
    this.location.path('/loan/' + this.loandetails.id + '/viewcollateral/' + collateralId).search({ status: this.loandetails.status.value });
  }

  viewDataTable(registeredTableName: Any, data: Any): void {
    if (this.datatabledetails.isMultirow) {
      this.location.path('/viewdatatableentry/' + registeredTableName + '/' + this.loandetails.id + '/' + data.row[0]);
    } else {
      this.location.path('/viewsingledatatableentry/' + registeredTableName + '/' + this.loandetails.id);
    }
  }

  viewLoanChargeDetails(chargeId: Any): void {
    this.location.path('/loan/' + this.loandetails.id + '/viewcharge/' + chargeId).search({ loanstatus: this.loandetails.status.value });
  }

  private reportUrl(reportName: string): string {
    const tenant = this.rootScope<string>('tenantIdentifier');
    return (
      this.hostUrl +
      API_VERSION_PATH +
      '/runreports/' +
      encodeURIComponent(reportName) +
      '?output-type=' +
      encodeURIComponent(this.formData.outputType) +
      '&tenantIdentifier=' +
      tenant +
      '&locale=' +
      this.localeCode
    );
  }

  viewprintdetails(): void {
    this.report = true;
    this.viewTransactionReport = false;
    this.viewReport = true;
    this.hidePentahoReport = true;
    this.formData.outputType = 'PDF';
    this.baseURL = this.reportUrl('Client Loan Account Schedule');
    this.startDate = this.dateFilter(this.date.fromDate, 'yyyy-MM-dd');
    this.endDate = this.dateFilter(this.date.toDate, 'yyyy-MM-dd');
    let reportParams = '';
    reportParams += encodeURIComponent('R_startDate') + '=' + encodeURIComponent(this.startDate) + '&';
    reportParams += encodeURIComponent('R_endDate') + '=' + encodeURIComponent(this.endDate) + '&';
    reportParams += encodeURIComponent('R_selectLoan') + '=' + encodeURIComponent(this.loandetails.accountNo);
    if (reportParams > '') {
      this.baseURL += '&' + reportParams;
    }
    this.viewReportDetails = this.sanitizer.bypassSecurityTrustResourceUrl(this.baseURL);
  }

  viewloantransactionreceipts(transactionId: Any): void {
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

  viewloantransactionjournalentries(id: Any): void {
    const transactionId = 'L' + id;
    const d = this.loandetails;
    if (d.clientId != null && d.clientId != '') {
      this.location
        .path('/viewtransactions/' + transactionId)
        .search({ productName: d.loanProductName, loanId: d.id, clientId: d.clientId, accountNo: d.accountNo, clientName: d.clientName });
    } else {
      this.location
        .path('/viewtransactions/' + transactionId)
        .search({ productName: d.loanProductName, loanId: d.id, accountNo: d.accountNo, groupId: d.group.id, groupName: d.group.name });
    }
  }

  printReport(): void {
    window.print();
    window.close();
  }

  deleteAll(apptableName: Any, entityId: Any): void {
    this.resourceFactory.DataTablesResource.delete({ datatablename: apptableName, entityId, genericResultSet: 'true' }, {}).subscribe(() =>
      this.bridge.reloadRoute(),
    );
  }

  deleteDocument(documentId: Any, index: number): void {
    this.resourceFactory.LoanDocumentResource.delete({ loanId: this.loandetails.id, documentId }, '').subscribe(() => this.loandocuments.splice(index, 1));
  }

  previewDocument(url: string, fileName: string): void {
    this.preview = true;
    this.fileUrl = this.hostUrl + url;
    this.fileUrlSafe = this.sanitizer.bypassSecurityTrustResourceUrl(this.fileUrl);
    if (fileName.toLowerCase().indexOf('.png') != -1) this.fileType = 'image/png';
    else if (fileName.toLowerCase().indexOf('.jpg') != -1 || fileName.toLowerCase().indexOf('.jpeg') != -1) this.fileType = 'image/jpg';
  }

  downloadDocument(_documentId: Any): void {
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

  showEdit(disbursementDetail: Any): boolean {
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
    for (const i in this.loandetails.disbursementDetails) {
      if (this.loandetails.disbursementDetails[i].actualDisbursementDate != null) {
        this.totalDisbursedAmount += this.loandetails.disbursementDetails[i].principal;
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
