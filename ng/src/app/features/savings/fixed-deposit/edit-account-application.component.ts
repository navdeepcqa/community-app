import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditDepositAccountController, EditDepositAccountControllerDeps } from './edit-deposit-account.ctrl';

/**
 * `#/editfixeddepositaccount/:id` (S7-R030). Port of `views/deposits/fixed/edit_account_application.html` + EditDepositAccountController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-edit-account-application',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-account-application.html',
})
export class EditAccountApplicationComponent extends LegacyScreen {
  protected readonly controllerFn = EditDepositAccountController;
  protected readonly controllerDeps = EditDepositAccountControllerDeps;
}
