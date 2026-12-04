import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ClosureScreen } from './closure-screen';

/** `#/accounts_closure` (S8-R010). Port of `accounts_closure.html` + AccountingClosureController (see ClosureScreen). */
@Component({
  selector: 'mifos-a-accounts-closure',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounts-closure.html',
})
export class AccountsClosureComponent extends ClosureScreen {}
