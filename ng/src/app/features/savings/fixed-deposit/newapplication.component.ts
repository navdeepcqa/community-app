import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateFixedDepositAccountController, CreateFixedDepositAccountControllerDeps } from './create-fixed-deposit-account.ctrl';

/**
 * `#/newclientfixeddepositaccount/:clientId` (S7-R028). Port of `views/deposits/fixed/newapplication.html` + CreateFixedDepositAccountController.
 */
@Component({
  selector: 'mifos-v-deposits-fixed-newapplication',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './newapplication.html',
})
export class NewapplicationComponent extends LegacyScreen {
  protected readonly controllerFn = CreateFixedDepositAccountController;
  protected readonly controllerDeps = CreateFixedDepositAccountControllerDeps;
}
