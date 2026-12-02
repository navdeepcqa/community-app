import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { CreateProvisoningEntriesController, CreateProvisoningEntriesControllerDeps } from './create-provisoning-entries.ctrl';

/**
 * `#/createprovisioningentries` (S8-R019). Port of `views/accounting/provisioning/CreateProvisioningEntries.html` + CreateProvisoningEntriesController.
 */
@Component({
  selector: 'mifos-a-create-provisioning-entries',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './create-provisioning-entries.html',
})
export class CreateProvisioningEntriesComponent extends LegacyScreen {
  protected readonly controllerFn = CreateProvisoningEntriesController;
  protected readonly controllerDeps = CreateProvisoningEntriesControllerDeps;
}
