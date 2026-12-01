import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateStandingInstructionController, CreateStandingInstructionControllerDeps } from './create-standing-instruction.ctrl';

/**
 * `#/createstandinginstruction/:officeId/:clientId/:accountType` (S7-R001). Port of `views/accounttransfers/create_standinginstruction.html` + CreateStandingInstructionController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-create-standinginstruction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './create-standinginstruction.html',
})
export class CreateStandinginstructionComponent extends LegacyScreen {
  protected readonly controllerFn = CreateStandingInstructionController;
  protected readonly controllerDeps = CreateStandingInstructionControllerDeps;
}
