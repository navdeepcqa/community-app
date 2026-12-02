import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewAccountTransferDetailsController, ViewAccountTransferDetailsControllerDeps } from './view-account-transfer-details.ctrl';

/**
 * `#/viewaccounttransfers/:id` (S7-R025). Port of `views/accounttransfers/view_accounttransfer.html` + ViewAccountTransferDetailsController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-view-accounttransfer',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-accounttransfer.html',
})
export class ViewAccounttransferComponent extends LegacyScreen {
  protected readonly controllerFn = ViewAccountTransferDetailsController;
  protected readonly controllerDeps = ViewAccountTransferDetailsControllerDeps;
}
