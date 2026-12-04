import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { DepositTransactionBase } from '../deposit-transaction';
import { SAVINGS_IMPORTS } from '../savings-imports';

/** #/viewfixeddepositaccounttrxn/:accountId/:transactionId (S7-R034). Port of views/deposits/fixed/view_fixed_deposit_transaction.html + ViewFixedDepositTransactionController. */
@Component({
  selector: 'mifos-v-deposits-fixed-view-fixed-deposit-transaction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-fixed-deposit-transaction.html',
})
export class ViewFixedDepositTransactionComponent extends DepositTransactionBase {
  protected readonly kind = 'fixeddepositaccounts';
  protected readonly accountView = '/viewfixeddepositaccount/';
}
