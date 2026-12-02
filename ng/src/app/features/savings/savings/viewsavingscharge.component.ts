import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewSavingChargeController, ViewSavingChargeControllerDeps } from './view-saving-charge.ctrl';

/**
 * `#/savings/:savingId/viewcharge/:id` (S7-R014). Port of `views/savings/viewsavingscharge.html` + ViewSavingChargeController.
 */
@Component({
  selector: 'mifos-v-savings-viewsavingscharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewsavingscharge.html',
})
export class ViewsavingschargeComponent extends LegacyScreen {
  protected readonly controllerFn = ViewSavingChargeController;
  protected readonly controllerDeps = ViewSavingChargeControllerDeps;
}
