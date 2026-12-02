import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditShareAccountController, EditShareAccountControllerDeps } from './edit-share-account.ctrl';

/**
 * `#/editshareaccount/:accountId` (S7-R047). Port of `views/shares/editshareaccount.html` + EditShareAccountController.
 */
@Component({
  selector: 'mifos-v-shares-editshareaccount',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './editshareaccount.html',
})
export class EditshareaccountComponent extends LegacyScreen {
  protected readonly controllerFn = EditShareAccountController;
  protected readonly controllerDeps = EditShareAccountControllerDeps;
}
