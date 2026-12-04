import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { currentApiConfig, API_VERSION_PATH } from '../../../core/api-config';
import { AccountDetails, AccountDetailsBase, DatatableDetails } from '../account-details';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { run } from '../savings-shared';
import { SavingsCharge, SavingsTransaction } from '../savings.models';

/** Event (button name without `button.`) → path for the simple navigations of the account view. */
const PATHS: Record<string, (id: number) => string> = {
  modifyapplication: (id) => '/editsavingaccount/' + id,
  approve: (id) => '/savingaccount/' + id + '/approve',
  reject: (id) => '/savingaccount/' + id + '/reject',
  withdrawnbyclient: (id) => '/savingaccount/' + id + '/withdrawnByApplicant',
  undoapproval: (id) => '/savingaccount/' + id + '/undoapproval',
  activate: (id) => '/savingaccount/' + id + '/activate',
  deposit: (id) => '/savingaccount/' + id + '/deposit',
  withdraw: (id) => '/savingaccount/' + id + '/withdrawal',
  addcharge: (id) => '/savingaccounts/' + id + '/charges',
  close: (id) => '/savingaccount/' + id + '/close',
  assignSavingsOfficer: (id) => '/assignsavingsofficer/' + id,
  unAssignSavingsOfficer: (id) => '/unassignsavingsofficer/' + id,
  postInterestAsOn: (id) => '/savingaccount/' + id + '/postInterestAsOn',
  hold: (id) => '/savingaccount/' + id + '/hold',
  unhold: (id) => '/savingaccount/' + id + '/hold',
};

/**
 * `#/viewsavingaccount/:id` (S7-R013). Port of `views/savings/view_saving_account_details.html` + ViewSavingDetailsController:
 * the savings account with its status buttons, summary, transactions, charges, standing instructions, datatables and the
 * transaction / account statement reports.
 */
@Component({
  selector: 'mifos-v-savings-view-saving-account-details',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-saving-account-details.html',
})
export class ViewSavingAccountDetailsComponent extends AccountDetailsBase {
  private readonly sanitizer = inject(DomSanitizer);

  report = false;
  hidePentahoReport = true;
  showActiveCharges = true;
  printbtn = false;
  viewReport = false;
  viewSavingReport = false;
  viewTransactionReport = false;
  viewReportDetails?: SafeResourceUrl;
  formData: { outputType?: string } = {};
  date: { fromDate?: Date | string; toDate?: Date | string } = {};
  groupLevel?: string | number;
  showonhold = true;
  chargePayAction = false;
  annualdueDate?: Date;
  showDataTableAddButton = false;
  showDataTableEditButton = false;

  protected loadAccount(id: string): Observable<AccountDetails> {
    return this.savings.get<AccountDetails>({ accountId: id, associations: 'all' });
  }

  protected onAccount(data: AccountDetails): void {
    const d = data;
    d.availableBalance = d.enforceMinRequiredBalance
      ? !d.lienAllowed
        ? (d.summary?.accountBalance ?? NaN) - (d.minRequiredBalance ?? NaN)
        : d.summary?.availableBalance
      : d.summary?.availableBalance;
    this.convertDateArrayToObject('date');
    if (d.groupId) {
      run(this.lookups.group<{ groupLevel?: string }>(d.groupId), (group) => (this.groupLevel = group.groupLevel));
    }
    this.showonhold = data.onHoldFunds !== undefined;
    this.date.toDate = new Date();
    this.date.fromDate = new Date(String(data.timeline?.activatedOnDate));
    this.readStatus(data);
    this.chargePayAction = data.status?.value == 'Active';
    const status = data.status?.value;
    if (status == 'Submitted and pending approval') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.modifyapplication', icon: 'fa fa-pencil ', taskPermissionName: 'UPDATE_SAVINGSACCOUNT' },
          { name: 'button.approve', icon: 'fa fa-check', taskPermissionName: 'APPROVE_SAVINGSACCOUNT' },
        ],
        options: [
          { name: 'button.reject', taskPermissionName: 'REJECT_SAVINGSACCOUNT' },
          { name: 'button.withdrawnbyclient', taskPermissionName: 'WITHDRAW_SAVINGSACCOUNT' },
          { name: 'button.addcharge', taskPermissionName: 'CREATE_SAVINGSACCOUNTCHARGE' },
          { name: 'button.delete', taskPermissionName: 'DELETE_SAVINGSACCOUNT' },
        ],
      };
    }
    if (status == 'Approved') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.undoapproval', icon: 'fa faf-undo', taskPermissionName: 'APPROVALUNDO_SAVINGSACCOUNT' },
          { name: 'button.activate', icon: 'fa fa-check', taskPermissionName: 'ACTIVATE_SAVINGSACCOUNT' },
          { name: 'button.addcharge', icon: 'fa fa-plus', taskPermissionName: 'CREATE_SAVINGSACCOUNTCHARGE' },
        ],
      };
    }
    if (status == 'Active') {
      const options = [
        { name: 'button.postInterest', taskPermissionName: 'POSTINTEREST_SAVINGSACCOUNT' },
        { name: 'button.addcharge', taskPermissionName: 'CREATE_SAVINGSACCOUNTCHARGE' },
        { name: 'button.close', taskPermissionName: 'CLOSE_SAVINGSACCOUNT' },
      ];
      this.buttons = {
        singlebuttons: [
          { name: 'button.postInterestAsOn', icon: 'icon-arrow-right', taskPermissionName: 'POSTINTEREST_SAVINGSACCOUNT' },
          { name: 'button.deposit', icon: 'fa fa-arrow-up', taskPermissionName: 'DEPOSIT_SAVINGSACCOUNT' },
          { name: 'button.withdraw', icon: 'fa fa-arrow-down', taskPermissionName: 'WITHDRAW_SAVINGSACCOUNT' },
          { name: 'button.calculateInterest', icon: 'fa fa-table', taskPermissionName: 'CALCULATEINTEREST_SAVINGSACCOUNT' },
          { name: 'button.hold', icon: 'fa fa-stop', taskPermissionName: 'HOLD_SAVINGSACCOUNT' },
        ],
        options,
      };
      if (data.clientId) {
        options.push({ name: 'button.transferFunds', taskPermissionName: 'CREATE_ACCOUNTTRANSFER' });
      }
      for (const charge of data.charges ? this.charges : []) {
        if (charge.name == 'Annual fee - INR') {
          options.push({ name: 'button.applyAnnualFees', taskPermissionName: 'APPLYANNUALFEE_SAVINGSACCOUNT' });
          this.annualChargeId = charge.id;
        }
      }
      const tax = this.withHoldTaxOption(data);
      if (tax) {
        options.push(tax as { name: string; taskPermissionName: string });
      }
    }
    if (data.subStatus?.value == 'Block') {
      this.buttons = { singlebuttons: [{ name: 'button.unhold', icon: 'icon-arrow-stop', taskPermissionName: 'UNHOLD_SAVINGSACCOUNT' }] };
    }
    if (data.annualFee) {
      const annualdueDate = data.annualFee.feeOnMonthDay ?? [];
      annualdueDate.push(new Date().getFullYear());
      this.annualdueDate = new Date(String(annualdueDate));
    }
  }

  protected override onDatatable(data: DatatableDetails): void {
    this.showDataTableAddButton = !data.isData || !!data.isMultirow;
    this.showDataTableEditButton = !!data.isData && !data.isMultirow;
  }

  isDebit(type: (NonNullable<SavingsTransaction['transactionType']> & { feeDeduction?: boolean; overdraftInterest?: boolean; withholdTax?: boolean; amountHold?: boolean }) | undefined): boolean {
    return type?.withdrawal == true || type?.feeDeduction == true || type?.overdraftInterest == true || type?.withholdTax == true || type?.amountHold == true;
  }

  routeTo(savingsAccountId: number | undefined, transactionId: number, accountTransfer: unknown, transferId: number | undefined): void {
    if (accountTransfer) {
      this.nav.go('/viewaccounttransfers/' + transferId);
    } else {
      this.nav.go('/viewsavingtrxn/' + savingsAccountId + '/trxnId/' + transactionId);
    }
  }

  isRecurringCharge(charge: SavingsCharge): boolean {
    const v = charge.chargeTimeType?.value;
    return v == 'Monthly Fee' || v == 'Annual Fee' || v == 'Weekly Fee';
  }

  viewCharge(id: number): void {
    this.nav.goWithQuery('/savings/' + this.savingaccountdetails?.id + '/viewcharge/' + id, { status: this.savingaccountdetails?.status?.value });
  }

  clickEvent(eventName: string, accountId: number): void {
    switch (eventName || '') {
      case 'delete':
        run(this.savings.delete<{ groupId?: number; clientId?: number }>({ accountId }, {}), (data) => {
          this.nav.go(data.clientId ? '/viewclient/' + data.clientId : '/viewgroup/' + data.groupId);
        });
        break;
      case 'calculateInterest':
      case 'postInterest':
        run(this.savings.save({ accountId, command: eventName }, {}), () => this.nav.reload());
        break;
      case 'applyAnnualFees':
        this.nav.go('/savingaccountcharge/' + accountId + '/applyAnnualFees/' + this.annualChargeId);
        break;
      case 'transferFunds':
        if (this.savingaccountdetails?.clientId) {
          this.nav.go('/accounttransfers/fromsavings/' + accountId);
        }
        break;
      case 'enableWithHoldTax':
      case 'disableWithHoldTax':
        this.setWithHoldTax(accountId, eventName == 'enableWithHoldTax');
        break;
      default: {
        const path = PATHS[eventName || ''];
        if (path) {
          this.nav.go(path(accountId));
        }
      }
    }
  }

  export(): void {
    this.report = true;
    this.printbtn = false;
    this.viewReport = false;
    this.viewSavingReport = true;
    this.viewTransactionReport = false;
  }

  viewJournalEntries(): void {
    this.nav.goWithQuery('/searchtransaction/', { savingsId: this.savingaccountdetails?.id });
  }

  viewSavingDetails(): void {
    this.report = false;
    this.hidePentahoReport = true;
    this.viewReport = false;
  }

  private reportUrl(reportName: string, reportParams: string): SafeResourceUrl {
    this.formData.outputType = 'PDF';
    const api = currentApiConfig();
    let url = api.host + API_VERSION_PATH + '/runreports/' + encodeURIComponent(reportName);
    url += '?output-type=' + encodeURIComponent(this.formData.outputType) + '&tenantIdentifier=' + api.tenantId + '&locale=' + this.fmt.localeCode;
    if (reportParams > '') {
      url += '&' + reportParams;
    }
    // the legacy view showed the report in an iframe ($sce.trustAsResourceUrl)
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  viewPrintDetails(): void {
    this.report = true;
    this.viewTransactionReport = false;
    this.viewReport = true;
    this.hidePentahoReport = true;
    const startDate = this.fmt.date(this.date.fromDate, 'yyyy-MM-dd');
    const endDate = this.fmt.date(this.date.toDate, 'yyyy-MM-dd');
    const params =
      encodeURIComponent('R_startDate') + '=' + encodeURIComponent(startDate) + '&' +
      encodeURIComponent('R_endDate') + '=' + encodeURIComponent(endDate) + '&' +
      encodeURIComponent('R_savingsAccountId') + '=' + encodeURIComponent(String(this.savingaccountdetails?.accountNo));
    this.viewReportDetails = this.reportUrl('Client Saving Transactions', params);
  }

  viewSavingsTransactionReceipts(transactionId: number): void {
    this.report = true;
    this.viewTransactionReport = true;
    this.viewSavingReport = false;
    this.printbtn = false;
    this.viewReport = true;
    this.hidePentahoReport = true;
    this.viewReportDetails = this.reportUrl('Savings Transaction Receipt', encodeURIComponent('R_transactionId') + '=' + encodeURIComponent(transactionId));
  }

  printReport(): void {
    window.print();
    window.close();
  }

  checkStatus(): boolean {
    const s = this.status;
    return s == 'Active' || s == 'Closed' || s == 'Transfer in progress' || s == 'Transfer on hold' || s == 'Premature Closed' || s == 'Matured';
  }
}
