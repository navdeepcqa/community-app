import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditSavingAccountController, EditSavingAccountControllerDeps } from './edit-saving-account.ctrl';

/**
 * `#/editsavingaccount/:id` (S7-R018). Port of `views/savings/edit_saving_account_application.html` + EditSavingAccountController.
 */
@Component({
  selector: 'mifos-v-savings-edit-saving-account-application',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-saving-account-application.html',
})
export class EditSavingAccountApplicationComponent extends LegacyScreen {
  protected readonly controllerFn = EditSavingAccountController;
  protected readonly controllerDeps = EditSavingAccountControllerDeps;
}
