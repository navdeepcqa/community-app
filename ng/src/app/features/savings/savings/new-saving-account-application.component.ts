import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateSavingAccountController, CreateSavingAccountControllerDeps } from './create-saving-account.ctrl';

/**
 * `#/new_client_saving_application/:clientId` (S7-R008), `#/new_group_saving_application/:groupId` (S7-R010), `#/new_group_saving_application/:groupId/:centerEntity` (S7-R011), `#/new_jlg_saving_application/:groupId/:clientId` (S7-R012). Port of `views/savings/new_saving_account_application.html` + CreateSavingAccountController.
 */
@Component({
  selector: 'mifos-v-savings-new-saving-account-application',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './new-saving-account-application.html',
})
export class NewSavingAccountApplicationComponent extends LegacyScreen {
  protected readonly controllerFn = CreateSavingAccountController;
  protected readonly controllerDeps = CreateSavingAccountControllerDeps;
}
