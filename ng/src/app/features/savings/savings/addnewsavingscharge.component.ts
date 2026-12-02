import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { AddNewSavingsChargeController, AddNewSavingsChargeControllerDeps } from './add-new-savings-charge.ctrl';

/**
 * `#/savingaccounts/:id/charges` (S7-R024). Port of `views/savings/addnewsavingscharge.html` + AddNewSavingsChargeController.
 */
@Component({
  selector: 'mifos-v-savings-addnewsavingscharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './addnewsavingscharge.html',
})
export class AddnewsavingschargeComponent extends LegacyScreen {
  protected readonly controllerFn = AddNewSavingsChargeController;
  protected readonly controllerDeps = AddNewSavingsChargeControllerDeps;
}
