import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ShareAccountActionsController, ShareAccountActionsControllerDeps } from './share-account-actions.ctrl';

/**
 * `#/shareaccount/:accountId/:action` (S7-R048), `#/shareaccount/:accountId/purchasedshares/:purchasedSharesId/:action` (S7-R049). Port of `views/shares/shareaccountactions.html` + ShareAccountActionsController.
 */
@Component({
  selector: 'mifos-v-shares-shareaccountactions',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './shareaccountactions.html',
})
export class ShareaccountactionsComponent extends LegacyScreen {
  protected readonly controllerFn = ShareAccountActionsController;
  protected readonly controllerDeps = ShareAccountActionsControllerDeps;
}
