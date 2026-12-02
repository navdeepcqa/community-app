import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { SavingAccountActionsController, SavingAccountActionsControllerDeps } from './saving-account-actions.ctrl';

/**
 * `#/savingaccount/:id/:action` (S7-R021), `#/savingaccountcharge/:id/:action/:chargeId` (S7-R023). Port of `views/savings/saving_account_actions.html` + SavingAccountActionsController.
 */
@Component({
  selector: 'mifos-v-savings-saving-account-actions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './saving-account-actions.html',
})
export class SavingAccountActionsComponent extends LegacyScreen {
  protected readonly controllerFn = SavingAccountActionsController;
  protected readonly controllerDeps = SavingAccountActionsControllerDeps;
}
