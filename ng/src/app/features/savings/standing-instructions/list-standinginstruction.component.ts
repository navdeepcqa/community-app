import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ListStandingInstructionController, ListStandingInstructionControllerDeps } from './list-standing-instruction.ctrl';

/**
 * `#/liststandinginstructions/:officeId/:clientId` (S7-R004). Port of `views/accounttransfers/list_standinginstruction.html` + ListStandingInstructionController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-list-standinginstruction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-standinginstruction.html',
})
export class ListStandinginstructionComponent extends LegacyScreen {
  protected readonly controllerFn = ListStandingInstructionController;
  protected readonly controllerDeps = ListStandingInstructionControllerDeps;
}
