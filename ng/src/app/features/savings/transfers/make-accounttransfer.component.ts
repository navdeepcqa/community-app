import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { MakeAccountTransferController, MakeAccountTransferControllerDeps } from './make-account-transfer.ctrl';

/**
 * `#/accounttransfers/:accountType/:accountId` (S7-R026). Port of `views/accounttransfers/make_accounttransfer.html` + MakeAccountTransferController.
 */
@Component({
  selector: 'mifos-v-accounttransfers-make-accounttransfer',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './make-accounttransfer.html',
})
export class MakeAccounttransferComponent extends LegacyScreen {
  protected readonly controllerFn = MakeAccountTransferController;
  protected readonly controllerDeps = MakeAccountTransferControllerDeps;
}
