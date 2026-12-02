import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewShareAccountController, ViewShareAccountControllerDeps } from './view-share-account.ctrl';

/**
 * `#/viewshareaccount/:id` (S7-R046). Port of `views/shares/viewshareaccount.html` + ViewShareAccountController.
 */
@Component({
  selector: 'mifos-v-shares-viewshareaccount',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewshareaccount.html',
})
export class ViewshareaccountComponent extends LegacyScreen {
  protected readonly controllerFn = ViewShareAccountController;
  protected readonly controllerDeps = ViewShareAccountControllerDeps;
}
