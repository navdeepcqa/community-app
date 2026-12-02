import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewAllProvisoningEntriesController, ViewAllProvisoningEntriesControllerDeps } from './view-all-provisoning-entries.ctrl';

/**
 * `#/viewprovisioningentries` (S8-R018). Port of `views/accounting/provisioning/ProvisioningEntries.html` + ViewAllProvisoningEntriesController.
 */
@Component({
  selector: 'mifos-a-provisioning-entries',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './provisioning-entries.html',
})
export class ProvisioningEntriesComponent extends LegacyScreen {
  protected readonly controllerFn = ViewAllProvisoningEntriesController;
  protected readonly controllerDeps = ViewAllProvisoningEntriesControllerDeps;
}
