import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateShareAccountController, CreateShareAccountControllerDeps } from './create-share-account.ctrl';

/**
 * `#/createshareaccount/:clientId` (S7-R045). Port of `views/shares/createshareaccount.html` + CreateShareAccountController.
 */
@Component({
  selector: 'mifos-v-shares-createshareaccount',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './createshareaccount.html',
})
export class CreateshareaccountComponent extends LegacyScreen {
  protected readonly controllerFn = CreateShareAccountController;
  protected readonly controllerDeps = CreateShareAccountControllerDeps;
}
