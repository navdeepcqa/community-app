import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { DefineOpeningBalancesController, DefineOpeningBalancesControllerDeps } from './define-opening-balances.ctrl';

/**
 * `#/openingbalances` (S8-R017). Port of `views/accounting/openingbalances.html` + DefineOpeningBalancesController.
 */
@Component({
  selector: 'mifos-a-openingbalances',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './openingbalances.html',
})
export class OpeningbalancesComponent extends LegacyScreen {
  protected readonly controllerFn = DefineOpeningBalancesController;
  protected readonly controllerDeps = DefineOpeningBalancesControllerDeps;
}
