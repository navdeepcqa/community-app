import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateRecurringDepositAccountController, CreateRecurringDepositAccountControllerDeps } from './create-recurring-deposit-account.ctrl';

/**
 * `#/newclientrecurringdepositaccount/:clientId` (S7-R035). Port of `views/deposits/recurring/newapplication.html` + CreateRecurringDepositAccountController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-newapplication',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './newapplication.html',
})
export class NewapplicationComponent extends LegacyScreen {
  protected readonly controllerFn = CreateRecurringDepositAccountController;
  protected readonly controllerDeps = CreateRecurringDepositAccountControllerDeps;
}
