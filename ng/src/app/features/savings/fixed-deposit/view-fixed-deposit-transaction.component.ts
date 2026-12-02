import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewFixedDepositTransactionController, ViewFixedDepositTransactionControllerDeps } from './view-fixed-deposit-transaction.ctrl';

/**
 * `#/viewfixeddepositaccounttrxn/:accountId/:transactionId` (S7-R034). Port of `views/deposits/fixed/view_fixed_deposit_transaction.html` + ViewFixedDepositTransactionController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-view-fixed-deposit-transaction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-fixed-deposit-transaction.html',
})
export class ViewFixedDepositTransactionComponent extends LegacyScreen {
  protected readonly controllerFn = ViewFixedDepositTransactionController;
  protected readonly controllerDeps = ViewFixedDepositTransactionControllerDeps;
}
