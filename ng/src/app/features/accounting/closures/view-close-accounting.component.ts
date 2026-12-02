import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewAccountingClosureController, ViewAccountingClosureControllerDeps } from './view-accounting-closure.ctrl';

/**
 * `#/view_close_accounting/:id` (S8-R011). Port of `views/accounting/view_close_accounting.html` + ViewAccountingClosureController.
 */
@Component({
  selector: 'mifos-a-view-close-accounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-close-accounting.html',
})
export class ViewCloseAccountingComponent extends LegacyScreen {
  protected readonly controllerFn = ViewAccountingClosureController;
  protected readonly controllerDeps = ViewAccountingClosureControllerDeps;
}
