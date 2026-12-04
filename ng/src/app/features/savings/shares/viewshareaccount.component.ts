import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingsApi, SharesApi } from '../savings.api';
import { run } from '../savings-shared';
import { PurchasedShares, SavingsCharge, ShareAccount } from '../savings.models';
import { NavigationService } from '../../../core/navigation.service';

interface ActionButton {
  name: string;
  icon?: string;
  taskPermissionName: string;
}

const PENDING = (s: PurchasedShares) => s.status?.code == 'purchasedSharesStatusType.applied' && s.type?.code == 'purchasedSharesType.purchased';

/** Event name (the button name without `button.`) → path under the account, or `edit`/`delete`. */
const ACTION_PATHS: Record<string, (id: number) => string> = {
  modifyapplication: (id) => '/editshareaccount/' + id,
  approve: (id) => '/shareaccount/' + id + '/approve',
  reject: (id) => '/shareaccount/' + id + '/reject',
  undoapproval: (id) => '/shareaccount/' + id + '/undoapproval',
  activate: (id) => '/shareaccount/' + id + '/activate',
  applyadditionalshares: (id) => '/shareaccount/' + id + '/applyadditionalshares',
  approveadditionalshares: (id) => '/shareaccount/' + id + '/approveadditionalshares',
  rejectadditionalshares: (id) => '/shareaccount/' + id + '/rejectadditionalshares',
  redeemshares: (id) => '/shareaccount/' + id + '/redeemshares',
  addcharge: (id) => '/shareaccount/' + id + '/charges',
  close: (id) => '/shareaccount/' + id + '/close',
  assignSavingsOfficer: (id) => '/assignshareofficer/' + id,
  unAssignSavingsOfficer: (id) => '/unassignshareofficer/' + id,
};

/**
 * `#/viewshareaccount/:id` (S7-R046). Port of `views/shares/viewshareaccount.html` + ViewShareAccountController: the share
 * account, its status buttons, purchased shares, charges and dividends.
 */
@Component({
  selector: 'mifos-v-shares-viewshareaccount',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewshareaccount.html',
})
export class ViewshareaccountComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SharesApi);
  private readonly savings = inject(SavingsApi);
  private readonly nav = inject(NavigationService);

  shareaccountdetails?: ShareAccount;
  buttons?: { singlebuttons: ActionButton[]; options?: ActionButton[] };
  purchasedShares: PurchasedShares[] = [];
  charges: SavingsCharge[] = [];
  dividends: NonNullable<ShareAccount['dividends']> = [];
  showActiveCharges = true;
  showDividends = false;
  purchasedSharesTableShow = false;
  chargeTableShow = false;
  annualChargeId?: number;

  ngOnInit(): void {
    run(this.api.get<ShareAccount>({ shareAccountId: this.routeParams()?.['id'] }), (data) => {
      this.shareaccountdetails = data;
      const status = data.status?.value;
      if (data.dividends && data.dividends.length > 0) {
        this.showDividends = true;
        this.dividends = data.dividends;
      }
      let pending = false;
      if (data.purchasedShares) {
        this.purchasedShares = data.purchasedShares;
        pending = data.purchasedShares.some(PENDING);
        this.purchasedSharesTableShow = true;
      }
      if (data.charges) {
        this.charges = data.charges;
        this.chargeTableShow = true;
      }
      if (status == 'Submitted and pending approval') {
        this.buttons = {
          singlebuttons: [
            { name: 'button.modifyapplication', icon: 'fa fa-pencil ', taskPermissionName: 'UPDATE_SHAREACCOUNT' },
            { name: 'button.approve', icon: 'fa fa-check', taskPermissionName: 'APPROVE_SHAREACCOUNT' },
          ],
          options: [
            { name: 'button.reject', taskPermissionName: 'REJECT_SHAREACCOUNT' },
            { name: 'button.delete', taskPermissionName: 'DELETE_SHAREACCOUNT' },
          ],
        };
      }
      if (status == 'Approved') {
        this.buttons = {
          singlebuttons: [
            { name: 'button.undoapproval', icon: 'fa fa-undo', taskPermissionName: 'APPROVALUNDO_SHAREACCOUNT' },
            { name: 'button.activate', icon: 'fa fa-check', taskPermissionName: 'ACTIVATE_SHAREACCOUNT' },
          ],
        };
      }
      if (status == 'Active') {
        const apply = { name: 'button.applyadditionalshares', icon: 'fa fa-arrow-right', taskPermissionName: 'APPLYADDITIONAL_SHAREACCOUNT' };
        const redeem = { name: 'button.redeemshares', icon: 'fa fa-arrow-left', taskPermissionName: 'WITHDRAW_SAVINGSACCOUNT' };
        const singlebuttons = pending
          ? [
              apply,
              { name: 'button.approveadditionalshares', icon: 'fa fa-arrow-right', taskPermissionName: 'APPROVEADDITIONAL_SHAREACCOUNT' },
              { name: 'button.rejectadditionalshares', icon: 'fa fa-arrow-right', taskPermissionName: 'REJECTADDITIONAL_SHAREACCOUNT' },
              redeem,
            ]
          : [apply, redeem];
        this.buttons = { singlebuttons, options: [{ name: 'button.close', taskPermissionName: 'CLOSE_SHAREACCOUNT' }] };
        for (const charge of data.charges ? this.charges : []) {
          if (charge.name == 'Annual fee - INR') {
            this.buttons.options!.push({ name: 'button.applyAnnualFees', taskPermissionName: 'APPLYANNUALFEE_SAVINGSACCOUNT' });
            this.annualChargeId = charge.id;
          }
        }
      }
    });
  }

  clickEvent(eventName: string, accountId: number): void {
    if (eventName == 'delete') {
      run(this.savings.delete<{ groupId?: number; clientId?: number }>({ accountId }, {}), (data) => {
        this.nav.go(data.clientId ? '/viewclient/' + data.clientId : '/viewgroup/' + data.groupId);
      });
      return;
    }
    const path = ACTION_PATHS[eventName || ''];
    if (path) {
      this.nav.go(path(accountId));
    }
  }
}
