import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { HoldSavingsAccountController, HoldSavingsAccountControllerDeps } from './hold-savings-account.ctrl';

/**
 * `#/savingaccount/:savingsId/hold` (S7-R016). Port of `views/savings/holdSavingsAccount.html` + HoldSavingsAccountController.
 */
@Component({
  selector: 'mifos-v-savings-hold-savings-account',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './hold-savings-account.html',
})
export class HoldSavingsAccountComponent extends LegacyScreen {
  protected readonly controllerFn = HoldSavingsAccountController;
  protected readonly controllerDeps = HoldSavingsAccountControllerDeps;
}
