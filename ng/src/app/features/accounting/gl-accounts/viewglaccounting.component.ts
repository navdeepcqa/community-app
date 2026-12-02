import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccViewGLAccountContoller, AccViewGLAccountContollerDeps } from './acc-view-glaccount-contoller.ctrl';

/**
 * `#/viewglaccount/:id` (S8-R004). Port of `views/accounting/viewglaccounting.html` + AccViewGLAccountContoller.
 */
@Component({
  selector: 'mifos-a-viewglaccounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './viewglaccounting.html',
})
export class ViewglaccountingComponent extends LegacyScreen {
  protected readonly controllerFn = AccViewGLAccountContoller;
  protected readonly controllerDeps = AccViewGLAccountContollerDeps;
}
