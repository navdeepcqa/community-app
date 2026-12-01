import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { AddNewMemberToGSIMController, AddNewMemberToGSIMControllerDeps } from './add-new-member-to-gsim.ctrl';

/**
 * `#/addnewmember/:groupId/:parentGSIMAccounNo/:gsimChildAccountId` (S7-R020). Port of `views/savings/addNewMemberToGSIM.html` + AddNewMemberToGSIMController.
 */
@Component({
  selector: 'mifos-v-savings-add-new-member-to-gsim',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './add-new-member-to-gsim.html',
})
export class AddNewMemberToGsimComponent extends LegacyScreen {
  protected readonly controllerFn = AddNewMemberToGSIMController;
  protected readonly controllerDeps = AddNewMemberToGSIMControllerDeps;
}
