import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { EditStandingInstructionController, EditStandingInstructionControllerDeps } from './edit-standing-instruction.ctrl';

/**
 * `#/editstandinginstruction/:instructionId/:from` (S7-R002). Port of `views/accounttransfers/edit_standinginstruction.html` + EditStandingInstructionController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-edit-standinginstruction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-standinginstruction.html',
})
export class EditStandinginstructionComponent extends LegacyScreen {
  protected readonly controllerFn = EditStandingInstructionController;
  protected readonly controllerDeps = EditStandingInstructionControllerDeps;
}
