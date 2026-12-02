import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { FixedDepositAccountActionsController, FixedDepositAccountActionsControllerDeps } from './fixed-deposit-account-actions.ctrl';

/**
 * `#/fixeddepositaccount/:id/:action` (S7-R032), `#/fixeddepositaccountcharge/:id/:action/:chargeId` (S7-R033). Port of `views/deposits/fixed/fixed_deposit_account_actions.html` + FixedDepositAccountActionsController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-fixed-deposit-account-actions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './fixed-deposit-account-actions.html',
})
export class FixedDepositAccountActionsComponent extends LegacyScreen {
  protected readonly controllerFn = FixedDepositAccountActionsController;
  protected readonly controllerDeps = FixedDepositAccountActionsControllerDeps;
}
