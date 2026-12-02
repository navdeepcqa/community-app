import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewRecurringDepositTransactionController, ViewRecurringDepositTransactionControllerDeps } from './view-recurring-deposit-transaction.ctrl';

/**
 * `#/viewrecurringdepositaccounttrxn/:accountId/:transactionId` (S7-R041). Port of `views/deposits/recurring/view_recurring_deposit_transaction.html` + ViewRecurringDepositTransactionController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-view-recurring-deposit-transaction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-recurring-deposit-transaction.html',
})
export class ViewRecurringDepositTransactionComponent extends LegacyScreen {
  protected readonly controllerFn = ViewRecurringDepositTransactionController;
  protected readonly controllerDeps = ViewRecurringDepositTransactionControllerDeps;
}
