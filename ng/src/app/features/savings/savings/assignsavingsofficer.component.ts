import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { AssignSavingsOfficerController, AssignSavingsOfficerControllerDeps } from './assign-savings-officer.ctrl';

/**
 * `#/assignsavingsofficer/:id` (S7-R043). Port of `views/savings/assignsavingsofficer.html` + AssignSavingsOfficerController.
 */
@Component({
  selector: 'mifos-v-savings-assignsavingsofficer',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './assignsavingsofficer.html',
})
export class AssignsavingsofficerComponent extends LegacyScreen {
  protected readonly controllerFn = AssignSavingsOfficerController;
  protected readonly controllerDeps = AssignSavingsOfficerControllerDeps;
}
