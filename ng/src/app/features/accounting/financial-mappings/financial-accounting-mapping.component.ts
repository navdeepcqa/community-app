import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { FinancialActivityMappingsController, FinancialActivityMappingsControllerDeps } from './financial-activity-mappings.ctrl';

/**
 * `#/financialactivityaccountmappings` (S8-R025). Port of `views/accounting/financial_accounting_mapping.html` + FinancialActivityMappingsController.
 */
@Component({
  selector: 'mifos-a-financial-accounting-mapping',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './financial-accounting-mapping.html',
})
export class FinancialAccountingMappingComponent extends LegacyScreen {
  protected readonly controllerFn = FinancialActivityMappingsController;
  protected readonly controllerDeps = FinancialActivityMappingsControllerDeps;
}
