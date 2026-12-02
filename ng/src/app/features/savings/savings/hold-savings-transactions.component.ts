import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { HoldSavingsTransactionController, HoldSavingsTransactionControllerDeps } from './hold-savings-transaction.ctrl';

/**
 * `#/viewsavingsholdtransactions/:savingsId` (S7-R017). Port of `views/savings/holdSavingsTransactions.html` + HoldSavingsTransactionController.
 */
@Component({
  selector: 'mifos-v-savings-hold-savings-transactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './hold-savings-transactions.html',
})
export class HoldSavingsTransactionsComponent extends LegacyScreen {
  protected readonly controllerFn = HoldSavingsTransactionController;
  protected readonly controllerDeps = HoldSavingsTransactionControllerDeps;
}
