import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewSavingDetailsController, ViewSavingDetailsControllerDeps } from './view-saving-details.ctrl';

/**
 * `#/viewsavingaccount/:id` (S7-R013). Port of `views/savings/view_saving_account_details.html` + ViewSavingDetailsController.
 */
@Component({
  selector: 'mifos-v-savings-view-saving-account-details',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-saving-account-details.html',
})
export class ViewSavingAccountDetailsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewSavingDetailsController;
  protected readonly controllerDeps = ViewSavingDetailsControllerDeps;
}
