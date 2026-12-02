import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { AddNewFixedDepositChargeController, AddNewFixedDepositChargeControllerDeps } from './add-new-fixed-deposit-charge.ctrl';

/**
 * `#/fixeddepositaccount/:id/charges` (S7-R031). Port of `views/deposits/fixed/add_new_fixed_deposit_charge.html` + AddNewFixedDepositChargeController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-add-new-fixed-deposit-charge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-fixed-deposit-charge.html',
})
export class AddNewFixedDepositChargeComponent extends LegacyScreen {
  protected readonly controllerFn = AddNewFixedDepositChargeController;
  protected readonly controllerDeps = AddNewFixedDepositChargeControllerDeps;
}
