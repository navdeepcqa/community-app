import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { PeriodicAccrualAccountingController, PeriodicAccrualAccountingControllerDeps } from './periodic-accrual-accounting.ctrl';

/**
 * `#/run_periodic_accrual` (S8-R016). Port of `views/accounting/periodic_accrual_accounting.html` + PeriodicAccrualAccountingController.
 */
@Component({
  selector: 'mifos-a-periodic-accrual-accounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './periodic-accrual-accounting.html',
})
export class PeriodicAccrualAccountingComponent extends LegacyScreen {
  protected readonly controllerFn = PeriodicAccrualAccountingController;
  protected readonly controllerDeps = PeriodicAccrualAccountingControllerDeps;
}
