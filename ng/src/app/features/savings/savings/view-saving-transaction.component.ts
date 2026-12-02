import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewSavingsTransactionController, ViewSavingsTransactionControllerDeps } from './view-savings-transaction.ctrl';

/**
 * `#/viewsavingtrxn/:accountId/trxnId/:id` (S7-R027). Port of `views/savings/view_saving_transaction.html` + ViewSavingsTransactionController.
 */
@Component({
  selector: 'mifos-v-savings-view-saving-transaction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-saving-transaction.html',
})
export class ViewSavingTransactionComponent extends LegacyScreen {
  protected readonly controllerFn = ViewSavingsTransactionController;
  protected readonly controllerDeps = ViewSavingsTransactionControllerDeps;
}
