import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { RecurringDepositAccountActionsController, RecurringDepositAccountActionsControllerDeps } from './recurring-deposit-account-actions.ctrl';

/**
 * `#/recurringdepositaccount/:id/:action` (S7-R039), `#/recurringdepositaccountcharge/:id/:action/:chargeId` (S7-R040). Port of `views/deposits/recurring/recurring_deposit_account_actions.html` + RecurringDepositAccountActionsController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-recurring-deposit-account-actions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './recurring-deposit-account-actions.html',
})
export class RecurringDepositAccountActionsComponent extends LegacyScreen {
  protected readonly controllerFn = RecurringDepositAccountActionsController;
  protected readonly controllerDeps = RecurringDepositAccountActionsControllerDeps;
}
