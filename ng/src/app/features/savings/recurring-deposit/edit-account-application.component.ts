import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditRecurringDepositAccountController, EditRecurringDepositAccountControllerDeps } from './edit-recurring-deposit-account.ctrl';

/**
 * `#/editrecurringdepositaccount/:id` (S7-R037). Port of `views/deposits/recurring/edit_account_application.html` + EditRecurringDepositAccountController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-edit-account-application',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-account-application.html',
})
export class EditAccountApplicationComponent extends LegacyScreen {
  protected readonly controllerFn = EditRecurringDepositAccountController;
  protected readonly controllerDeps = EditRecurringDepositAccountControllerDeps;
}
