import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ListOnHoldTransactionController, ListOnHoldTransactionControllerDeps } from './list-on-hold-transaction.ctrl';

/**
 * `#/viewonholdtransactions/:savingsId/:fromPath/:fromPathId` (S7-R015), `#/viewguarantortransactions/:savingsId/:fundingId/:fromPath/:fromPathId` (S7-R042). Port of `views/savings/list_onhold_transactions.html` + ListOnHoldTransactionController.
 */
@Component({
  selector: 'mifos-v-savings-list-onhold-transactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-onhold-transactions.html',
})
export class ListOnholdTransactionsComponent extends LegacyScreen {
  protected readonly controllerFn = ListOnHoldTransactionController;
  protected readonly controllerDeps = ListOnHoldTransactionControllerDeps;
}
