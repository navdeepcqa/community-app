import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewFinancialActivityController, ViewFinancialActivityControllerDeps } from './view-financial-activity.ctrl';

/**
 * `#/viewfinancialactivitymapping/:mappingId` (S8-R024). Port of `views/accounting/view_financial_activity.html` + ViewFinancialActivityController.
 */
@Component({
  selector: 'mifos-a-view-financial-activity',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-financial-activity.html',
})
export class ViewFinancialActivityComponent extends LegacyScreen {
  protected readonly controllerFn = ViewFinancialActivityController;
  protected readonly controllerDeps = ViewFinancialActivityControllerDeps;
}
