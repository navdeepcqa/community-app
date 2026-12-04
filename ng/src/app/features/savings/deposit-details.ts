import { Directive, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccountButtons, AccountDetails, AccountDetailsBase } from './account-details';
import { DepositApi, DepositKind } from './savings.api';
import { run } from './savings-shared';
import { SavingsTransaction } from './savings.models';

/**
 * Fixed and recurring deposit account views (ViewFixedDepositAccountDetailsController,
 * ViewRecurringDepositAccountDetailsController): the shared account view plus the interest chart heading, available
 * balance and the deposit commands.
 */
@Directive()
export abstract class DepositDetailsBase extends AccountDetailsBase {
  private readonly deposits = inject(DepositApi);
  protected abstract readonly kind: DepositKind;
  /** e.g. `fixeddepositaccount` (action routes) and `fixeddepositaccount` view prefix. */
  protected abstract readonly actionPath: string;
  protected abstract readonly editPath: string;

  heading?: string;

  protected loadAccount(id: string): Observable<AccountDetails> {
    return this.deposits.get<AccountDetails>(this.kind, { accountId: id, associations: 'all' });
  }

  protected onAccount(data: AccountDetails): void {
    data.availableBalance = data.enforceMinRequiredBalance
      ? (data.summary?.accountBalance ?? NaN) - (data.minRequiredOpeningBalance ?? NaN)
      : data.summary?.accountBalance;
    this.convertDateArrayToObject('date');
    this.heading = !data.status?.rejected && !data.status?.submittedAndPendingApproval ? 'label.heading.interestchart' : 'label.heading.summary';
    this.readStatus(data);
    const status = data.status?.value;
    if (status == 'Submitted and pending approval') {
      this.buttons = {
        singlebuttons: [
          { name: 'button.modifyapplication', icon: 'fa fa-pencil ' },
          { name: 'button.approve', icon: 'fa fa-check' },
        ],
        options: [{ name: 'button.reject' }, { name: 'button.withdrawnbyclient' }, { name: 'button.addcharge' }, { name: 'button.delete' }],
      };
    }
    this.statusButtons(data, status);
  }

  /** Buttons for Approved, Active and Matured accounts. */
  protected abstract statusButtons(data: AccountDetails, status: string | undefined): void;

  /** Adds "apply annual fees" for the annual fee charge (recurring deposits). */
  protected annualFeeOption(data: AccountDetails, buttons: AccountButtons): void {
    for (const charge of data.charges ? this.charges : []) {
      if (charge.name == 'Annual fee - INR') {
        buttons.options!.push({ name: 'button.applyAnnualFees' });
        this.annualChargeId = charge.id;
      }
    }
  }

  isDebit(type: (NonNullable<SavingsTransaction['transactionType']> & { feeDeduction?: boolean; withholdTax?: boolean }) | undefined): boolean {
    return type?.withdrawal == true || type?.feeDeduction == true || type?.withholdTax == true;
  }

  clickEvent(eventName: string, accountId: number): void {
    const go = (suffix: string) => this.nav.go('/' + this.actionPath + '/' + accountId + suffix);
    switch (eventName || '') {
      case 'modifyapplication':
        this.nav.go('/' + this.editPath + '/' + accountId);
        break;
      case 'approve':
      case 'reject':
      case 'undoapproval':
      case 'activate':
      case 'deposit':
      case 'close':
      case 'prematureClose':
        go('/' + eventName);
        break;
      case 'withdrawnbyclient':
        go('/withdrawnByApplicant');
        break;
      case 'withdraw':
        go('/withdrawal');
        break;
      case 'addcharge':
        go('/charges');
        break;
      case 'delete':
        run(this.deposits.delete<{ groupId?: number; clientId?: number }>(this.kind, { accountId }, {}), (data) => {
          this.nav.go(data.clientId ? '/viewclient/' + data.clientId : '/viewgroup/' + data.groupId);
        });
        break;
      case 'calculateInterest':
      case 'postInterest':
        run(this.deposits.save(this.kind, { accountId, command: eventName }, {}), () => this.nav.reload());
        break;
      case 'enableWithHoldTax':
      case 'disableWithHoldTax':
        this.setWithHoldTax(accountId, eventName == 'enableWithHoldTax');
        break;
    }
  }
}
