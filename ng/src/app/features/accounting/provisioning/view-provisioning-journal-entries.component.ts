import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewProvisioningJournalEntriesController, ViewProvisioningJournalEntriesControllerDeps } from './view-provisioning-journal-entries.ctrl';

/**
 * `#/viewprovisioningjournalentry/:entryId` (S8-R021). Port of `views/accounting/provisioning/ViewProvisioningJournalEntries.html` + ViewProvisioningJournalEntriesController.
 */
@Component({
  selector: 'mifos-a-view-provisioning-journal-entries',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-provisioning-journal-entries.html',
})
export class ViewProvisioningJournalEntriesComponent extends LegacyScreen {
  protected readonly controllerFn = ViewProvisioningJournalEntriesController;
  protected readonly controllerDeps = ViewProvisioningJournalEntriesControllerDeps;
}
