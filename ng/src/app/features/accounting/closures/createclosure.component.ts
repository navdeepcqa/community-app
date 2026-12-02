import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingClosureController, AccountingClosureControllerDeps } from './accounting-closure.ctrl';

/**
 * `#/createclosure` (S8-R022). Port of `views/accounting/createclosure.html` + AccountingClosureController.
 */
@Component({
  selector: 'mifos-a-createclosure',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './createclosure.html',
})
export class CreateclosureComponent extends LegacyScreen {
  protected readonly controllerFn = AccountingClosureController;
  protected readonly controllerDeps = AccountingClosureControllerDeps;
}
