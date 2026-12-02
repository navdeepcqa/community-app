import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { SearchTransactionController, SearchTransactionControllerDeps } from './search-transaction.ctrl';

/**
 * `#/searchtransaction` (S8-R009). Port of `views/accounting/search_transaction.html` + SearchTransactionController.
 */
@Component({
  selector: 'mifos-a-search-transaction',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './search-transaction.html',
})
export class SearchTransactionComponent extends LegacyScreen {
  protected readonly controllerFn = SearchTransactionController;
  protected readonly controllerDeps = SearchTransactionControllerDeps;
}
