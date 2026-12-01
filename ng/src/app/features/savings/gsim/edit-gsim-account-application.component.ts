import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditGSIMAccountController, EditGSIMAccountControllerDeps } from './edit-gsimaccount.ctrl';

/**
 * `#/editgsimaccount/:parentGSIMId/:gsimChildAccountId/:groupId/:gsimAccountNumber` (S7-R019). Port of `views/savings/edit_gsim_account_application.html` + EditGSIMAccountController.
 */
@Component({
  selector: 'mifos-v-savings-edit-gsim-account-application',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-gsim-account-application.html',
})
export class EditGsimAccountApplicationComponent extends LegacyScreen {
  protected readonly controllerFn = EditGSIMAccountController;
  protected readonly controllerDeps = EditGSIMAccountControllerDeps;
}
