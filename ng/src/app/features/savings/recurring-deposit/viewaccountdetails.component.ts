import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewRecurringDepositAccountDetailsController, ViewRecurringDepositAccountDetailsControllerDeps } from './view-recurring-deposit-account-details.ctrl';

/**
 * `#/viewrecurringdepositaccount/:id` (S7-R036). Port of `views/deposits/recurring/viewaccountdetails.html` + ViewRecurringDepositAccountDetailsController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-viewaccountdetails',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewaccountdetails.html',
})
export class ViewaccountdetailsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewRecurringDepositAccountDetailsController;
  protected readonly controllerDeps = ViewRecurringDepositAccountDetailsControllerDeps;
}
