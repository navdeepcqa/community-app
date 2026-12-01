import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { AddNewRecurringDepositChargeController, AddNewRecurringDepositChargeControllerDeps } from './add-new-recurring-deposit-charge.ctrl';

/**
 * `#/recurringdepositaccount/:id/charges` (S7-R038). Port of `views/deposits/recurring/add_new_recurring_deposit_charge.html` + AddNewRecurringDepositChargeController.
 */
@Component({
  selector: 'mifos-v-deposits-recurring-add-new-recurring-deposit-charge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-recurring-deposit-charge.html',
})
export class AddNewRecurringDepositChargeComponent extends LegacyScreen {
  protected readonly controllerFn = AddNewRecurringDepositChargeController;
  protected readonly controllerDeps = AddNewRecurringDepositChargeControllerDeps;
}
