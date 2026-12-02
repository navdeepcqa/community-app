import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccCreateGLAccountController, AccCreateGLAccountControllerDeps } from './acc-create-glaccount.ctrl';

/**
 * `#/createglaccount` (S8-R003). Port of `views/accounting/createglaccounting.html` + AccCreateGLAccountController.
 */
@Component({
  selector: 'mifos-a-createglaccounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './createglaccounting.html',
})
export class CreateglaccountingComponent extends LegacyScreen {
  protected readonly controllerFn = AccCreateGLAccountController;
  protected readonly controllerDeps = AccCreateGLAccountControllerDeps;
}
