import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingClosureController, AccountingClosureControllerDeps } from './accounting-closure.ctrl';

/**
 * `#/accounts_closure` (S8-R010). Port of `views/accounting/accounts_closure.html` + AccountingClosureController.
 */
@Component({
  selector: 'mifos-a-accounts-closure',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounts-closure.html',
})
export class AccountsClosureComponent extends LegacyScreen {
  protected readonly controllerFn = AccountingClosureController;
  protected readonly controllerDeps = AccountingClosureControllerDeps;
}
