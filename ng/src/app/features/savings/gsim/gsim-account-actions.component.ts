import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { GSIMAccountActionsController, GSIMAccountActionsControllerDeps } from './gsimaccount-actions.ctrl';

/**
 * `#/gsimaccount/:parentId/:childId/:action/:groupId/:gsimAccountNumber` (S7-R022). Port of `views/savings/gsim_account_actions.html` + GSIMAccountActionsController.
 */
@Component({
  selector: 'mifos-v-savings-gsim-account-actions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './gsim-account-actions.html',
})
export class GsimAccountActionsComponent extends LegacyScreen {
  protected readonly controllerFn = GSIMAccountActionsController;
  protected readonly controllerDeps = GSIMAccountActionsControllerDeps;
}
