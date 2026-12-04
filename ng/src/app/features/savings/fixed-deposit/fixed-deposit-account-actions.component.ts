import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { DepositActionsBase } from '../deposit-actions';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { run } from '../savings-shared';

/**
 * `#/fixeddepositaccount/:id/:action` (S7-R032) and `#/fixeddepositaccountcharge/:id/:action/:chargeId` (S7-R033).
 * Port of `views/deposits/fixed/fixed_deposit_account_actions.html` + FixedDepositAccountActionsController (activation
 * shows the deposit plus the activation charge).
 */
@Component({
  selector: 'mifos-v-deposits-fixed-fixed-deposit-account-actions',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './fixed-deposit-account-actions.html',
})
export class FixedDepositAccountActionsComponent extends DepositActionsBase {
  protected readonly kind = 'fixeddepositaccounts';
  protected readonly titleKind = 'fixed';
  protected readonly accountView = '/viewfixeddepositaccount/';

  activationChargeAmount = 0;
  totalAmountIncludingActivationCharge = 0;
  depositAmount = 0;

  protected override beforeActions(): void {
    if (this.action == 'activate') {
      run(this.deposits.get<{ depositAmount: number; activationCharge: number }>(this.kind, { accountId: this.accountId, associations: 'charges' }), (data) => {
        this.totalAmountIncludingActivationCharge = data.depositAmount + parseFloat(String(data.activationCharge));
        this.depositAmount = data.depositAmount;
        this.activationChargeAmount = data.activationCharge;
      });
    }
  }
}
