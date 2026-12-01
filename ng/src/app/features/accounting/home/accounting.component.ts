import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';

/**
 * `#/accounting` (S8-R001). Port of `views/accounting/accounting.html`.
 */
@Component({
  selector: 'mifos-a-accounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting.html',
})
export class AccountingComponent extends LegacyScreen {
  protected readonly controllerFn = (): void => undefined;
  protected readonly controllerDeps: string[] = [];
}
