import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ClosureScreen } from './closure-screen';

/** `#/createclosure` (S8-R022). Port of `createclosure.html` + AccountingClosureController (see ClosureScreen). */
@Component({
  selector: 'mifos-a-createclosure',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './createclosure.html',
})
export class CreateclosureComponent extends ClosureScreen {}
