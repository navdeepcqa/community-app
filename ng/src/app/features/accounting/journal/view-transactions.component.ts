import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewTransactionController, ViewTransactionControllerDeps } from './view-transaction.ctrl';

/**
 * `#/viewtransactions/:transactionId` (S8-R007). Port of `views/accounting/view_transactions.html` + ViewTransactionController.
 */
@Component({
  selector: 'mifos-a-view-transactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-transactions.html',
})
export class ViewTransactionsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewTransactionController;
  protected readonly controllerDeps = ViewTransactionControllerDeps;
}
