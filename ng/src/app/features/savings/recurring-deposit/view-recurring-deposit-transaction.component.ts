import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DepositTransactionBase } from '../deposit-transaction';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** #/viewrecurringdepositaccounttrxn/:accountId/:transactionId (S7-R041). Port of views/deposits/recurring/view_recurring_deposit_transaction.html + ViewRecurringDepositTransactionController. */
@Component({
  selector: 'mifos-v-deposits-recurring-view-recurring-deposit-transaction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-recurring-deposit-transaction.html',
})
export class ViewRecurringDepositTransactionComponent extends DepositTransactionBase {
  protected readonly kind = 'recurringdepositaccounts';
  protected readonly accountView = '/viewrecurringdepositaccount/';
}
