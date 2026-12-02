import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { StandingInstructionsHistoryController, StandingInstructionsHistoryControllerDeps } from './standing-instructions-history.ctrl';

/**
 * `#/standinginstructions/history` (S7-R006). Port of `views/accounttransfers/standinginstructions_history.html` + StandingInstructionsHistoryController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-standinginstructions-history',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './standinginstructions-history.html',
})
export class StandinginstructionsHistoryComponent extends LegacyScreen {
  protected readonly controllerFn = StandingInstructionsHistoryController;
  protected readonly controllerDeps = StandingInstructionsHistoryControllerDeps;
}
