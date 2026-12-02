import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AddFinancialMappingController, AddFinancialMappingControllerDeps } from './add-financial-mapping.ctrl';

/**
 * `#/addfinancialmapping` (S8-R026). Port of `views/accounting/add_financial_accounting_mapping.html` + AddFinancialMappingController.
 */
@Component({
  selector: 'mifos-a-add-financial-accounting-mapping',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './add-financial-accounting-mapping.html',
})
export class AddFinancialAccountingMappingComponent extends LegacyScreen {
  protected readonly controllerFn = AddFinancialMappingController;
  protected readonly controllerDeps = AddFinancialMappingControllerDeps;
}
