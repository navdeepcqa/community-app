import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';

/** `#/accounting` (S8-R001). Port of `accounting.html` (links only, no controller). */
@Component({
  selector: 'mifos-a-accounting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting.html',
})
export class AccountingComponent {}
