import { Injectable } from '@angular/core';
import { LoanRate } from '../loans.models';

/**
 * State the legacy loan screens handed to each other through `$rootScope`: the loan account page stores the loan's
 * rates before opening a transaction (`$rootScope.rates`), and the transaction page reads them.
 */
@Injectable({ providedIn: 'root' })
export class LoanContext {
  rates: LoanRate[] | undefined = undefined;
}
