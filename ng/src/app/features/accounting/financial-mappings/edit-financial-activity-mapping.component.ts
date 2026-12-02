import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { EditFinancialActivityMappingController, EditFinancialActivityMappingControllerDeps } from './edit-financial-activity-mapping.ctrl';

/**
 * `#/editfinancialactivitymapping/:mappingId` (S8-R023). Port of `views/accounting/edit_financial_activity_mapping.html` + EditFinancialActivityMappingController.
 */
@Component({
  selector: 'mifos-a-edit-financial-activity-mapping',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './edit-financial-activity-mapping.html',
})
export class EditFinancialActivityMappingComponent extends LegacyScreen {
  protected readonly controllerFn = EditFinancialActivityMappingController;
  protected readonly controllerDeps = EditFinancialActivityMappingControllerDeps;
}
