import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewStandingInstructionController, ViewStandingInstructionControllerDeps } from './view-standing-instruction.ctrl';

/**
 * `#/viewstandinginstruction/:instructionId` (S7-R003). Port of `views/accounttransfers/view_standinginstruction.html` + ViewStandingInstructionController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-view-standinginstruction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-standinginstruction.html',
})
export class ViewStandinginstructionComponent extends LegacyScreen {
  protected readonly controllerFn = ViewStandingInstructionController;
  protected readonly controllerDeps = ViewStandingInstructionControllerDeps;
}
