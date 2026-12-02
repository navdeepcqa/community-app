import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { UnAssignSavingsOfficerController, UnAssignSavingsOfficerControllerDeps } from './un-assign-savings-officer.ctrl';

/**
 * `#/unassignsavingsofficer/:id` (S7-R044). Port of `views/savings/unassignsavingsofficer.html` + UnAssignSavingsOfficerController.
 */
@Component({
  selector: 'mifos-v-savings-unassignsavingsofficer',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './unassignsavingsofficer.html',
})
export class UnassignsavingsofficerComponent extends LegacyScreen {
  protected readonly controllerFn = UnAssignSavingsOfficerController;
  protected readonly controllerDeps = UnAssignSavingsOfficerControllerDeps;
}
