import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewFixedDepositAccountDetailsController, ViewFixedDepositAccountDetailsControllerDeps } from './view-fixed-deposit-account-details.ctrl';

/**
 * `#/viewfixeddepositaccount/:id` (S7-R029). Port of `views/deposits/fixed/viewaccountdetails.html` + ViewFixedDepositAccountDetailsController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-viewaccountdetails',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewaccountdetails.html',
})
export class ViewaccountdetailsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewFixedDepositAccountDetailsController;
  protected readonly controllerDeps = ViewFixedDepositAccountDetailsControllerDeps;
}
