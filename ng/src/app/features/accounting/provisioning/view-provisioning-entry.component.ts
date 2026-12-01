import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewProvisioningEntryController, ViewProvisioningEntryControllerDeps } from './view-provisioning-entry.ctrl';

/**
 * `#/viewprovisioningentry/:entryId` (S8-R020). Port of `views/accounting/provisioning/ViewProvisioningEntry.html` + ViewProvisioningEntryController.
 */
@Component({
  selector: 'mifos-a-view-provisioning-entry',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-provisioning-entry.html',
})
export class ViewProvisioningEntryComponent extends LegacyScreen {
  protected readonly controllerFn = ViewProvisioningEntryController;
  protected readonly controllerDeps = ViewProvisioningEntryControllerDeps;
}
