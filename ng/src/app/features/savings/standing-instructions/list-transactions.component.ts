import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ListTransactionsController, ListTransactionsControllerDeps } from './list-transactions.ctrl';

/**
 * `#/listaccounttransactions/:instructionId` (S7-R005). Port of `views/accounttransfers/list_transactions.html` + ListTransactionsController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-list-transactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-transactions.html',
})
export class ListTransactionsComponent extends LegacyScreen {
  protected readonly controllerFn = ListTransactionsController;
  protected readonly controllerDeps = ListTransactionsControllerDeps;
}
