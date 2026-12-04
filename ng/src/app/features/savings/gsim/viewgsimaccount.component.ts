import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { AccountButtons, AccountDetails } from '../account-details';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { GsimAccount, SavingsCharge } from '../savings.models';
import { NavigationService } from '../../../core/navigation.service';

/**
 * `#/viewgsimaccount/:groupId/:gsimAccountNumber` (S7-R007). Port of `views/savings/viewgsimaccount.html` +
 * ViewGSIMaccountController: the GSIM parent with its child accounts; the first child's status drives the buttons.
 */
@Component({
  selector: 'mifos-v-savings-viewgsimaccount',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewgsimaccount.html',
})
export class ViewgsimaccountComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);

  groupId = '';
  gsimAccountNumber = '';
  groupAccounts?: GsimAccount;
  savingaccountdetails?: AccountDetails;
  groupLevel?: string | number;
  buttons?: AccountButtons;
  showonhold = true;
  status?: string;
  choice = false;
  chargeAction = false;
  chargePayAction = false;
  charges: SavingsCharge[] = [];
  chargeTableShow = false;
  annualdueDate?: Date;
  annualChargeId?: number;
  date: { fromDate?: Date; toDate?: Date } = {};
  /** Not set by the legacy controller (no sort reversal, no filter). */
  readonly reverse = undefined;
  readonly isSavingNotClosed = undefined;
  private gsimChildAccountId = 0;
  private parentGSIMId = 0;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.groupId = p['groupId'];
    this.gsimAccountNumber = p['gsimAccountNumber'];
    run(this.lookups.gsimAccounts<GsimAccount[]>({ groupId: this.groupId, parentGSIMAccountNo: this.gsimAccountNumber }), (accounts) => {
      this.groupAccounts = accounts[0];
      this.gsimChildAccountId = accounts[0].childGSIMAccounts?.[0]?.id ?? 0;
      this.parentGSIMId = this.groupAccounts.gsimId ?? 0;
      run(this.api.get<AccountDetails>({ accountId: this.gsimChildAccountId, associations: 'all' }), (data) => this.onAccount(data));
    });
  }

  private onAccount(data: AccountDetails): void {
    this.savingaccountdetails = data;
    for (const t of data.transactions ?? []) {
      (t as unknown as Record<string, unknown>)['date'] = new Date(String(t.date));
    }
    if (data.groupId) {
      run(this.lookups.group<{ groupLevel?: string }>(data.groupId), (group) => (this.groupLevel = group.groupLevel));
    }
    this.showonhold = data.onHoldFunds !== undefined;
    this.date.toDate = new Date();
    this.date.fromDate = new Date(String(data.timeline?.activatedOnDate));
    this.status = data.status?.value;
    if (this.status == 'Submitted and pending approval' || this.status == 'Active' || this.status == 'Approved') {
      this.choice = true;
    }
    this.chargeAction = this.status == 'Submitted and pending approval';
    this.chargePayAction = this.status == 'Active';
    if (data.charges) {
      this.charges = data.charges;
      this.chargeTableShow = true;
    }
    if (this.status == 'Submitted and pending approval') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.modifyapplication', icon: 'fa fa-pencil ', taskPermissionName: 'UPDATE_SAVINGSACCOUNT' },
          { name: 'button.approve', icon: 'fa fa-check', taskPermissionName: 'APPROVE_SAVINGSACCOUNT' },
          { name: 'button.reject', icon: 'fa fa-remove-circle', taskPermissionName: 'REJECT_SAVINGSACCOUNT' },
        ],
      };
    }
    if (this.status == 'Approved') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.undoapproval', icon: 'fa faf-undo', taskPermissionName: 'APPROVALUNDO_SAVINGSACCOUNT' },
          { name: 'button.activate', icon: 'fa fa-check', taskPermissionName: 'ACTIVATE_SAVINGSACCOUNT' },
        ],
      };
    }
    if (this.status == 'Active') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.deposit', icon: 'fa fa-arrow-right', taskPermissionName: 'DEPOSIT_SAVINGSACCOUNT' },
          { name: 'button.close', icon: 'fa fa-ban-circle', taskPermissionName: 'CLOSE_SAVINGSACCOUNT' },
        ],
      };
    }
    if (data.annualFee) {
      const annualdueDate = data.annualFee.feeOnMonthDay ?? [];
      annualdueDate.push(new Date().getFullYear());
      this.annualdueDate = new Date(String(annualdueDate));
    }
  }

  routeToSaving(id: number, _depositTypeCode?: string): void {
    this.nav.go('/viewsavingaccount/' + id);
  }

  clickEvent(eventName: string, accountId: number): void {
    const gsim = (action: string) => '/gsimaccount/' + this.parentGSIMId + '/' + this.gsimChildAccountId + '/' + action + '/' + this.groupId + '/' + this.gsimAccountNumber;
    const reload = () => this.nav.reload();
    switch (eventName || '') {
      case 'modifyapplication':
        this.nav.go('/editgsimaccount/' + this.parentGSIMId + '/' + this.gsimChildAccountId + '/' + this.groupId + '/' + this.gsimAccountNumber);
        break;
      case 'approve':
      case 'reject':
      case 'undoapproval':
      case 'activate':
        this.nav.go(gsim(eventName));
        break;
      case 'deposit':
        this.nav.go(gsim('gsimDeposit'));
        break;
      case 'withdraw':
        this.nav.go(gsim('gsimWithdrawal'));
        break;
      case 'withdrawnbyclient':
        this.nav.go('/savingaccount/' + accountId + '/withdrawnByApplicant');
        break;
      case 'delete':
        run(this.api.delete<{ groupId?: number; clientId?: number }>({ accountId }, {}), (data) => {
          this.nav.go(data.clientId ? '/viewclient/' + data.clientId : '/viewgroup/' + data.groupId);
        });
        break;
      case 'addcharge':
        this.nav.go('/savingaccounts/' + accountId + '/charges');
        break;
      case 'calculateInterest':
      case 'postInterest':
        run(this.api.save({ accountId, command: eventName }, {}), reload);
        break;
      case 'applyAnnualFees':
        this.nav.go('/savingaccountcharge/' + accountId + '/applyAnnualFees/' + this.annualChargeId);
        break;
      case 'transferFunds':
        if (this.savingaccountdetails?.clientId) {
          this.nav.go('/accounttransfers/fromsavings/' + accountId);
        }
        break;
      case 'close':
        this.nav.go('/gsimaccount/' + this.parentGSIMId + '/' + this.gsimChildAccountId + '/close');
        break;
      case 'assignSavingsOfficer':
        this.nav.go('/assignsavingsofficer/' + accountId);
        break;
      case 'unAssignSavingsOfficer':
        this.nav.go('/unassignsavingsofficer/' + accountId);
        break;
      case 'enableWithHoldTax':
      case 'disableWithHoldTax':
        run(this.api.update({ accountId, command: 'updateWithHoldTax' }, { withHoldTax: eventName == 'enableWithHoldTax' }), reload);
        break;
      case 'postInterestAsOn':
        this.nav.go('/savingaccount/' + accountId + '/postInterestAsOn');
        break;
    }
  }
}
