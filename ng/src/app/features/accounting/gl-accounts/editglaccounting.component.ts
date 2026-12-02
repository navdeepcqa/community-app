import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccEditGLAccountController, AccEditGLAccountControllerDeps } from './acc-edit-glaccount.ctrl';

/**
 * `#/editglaccount/:id` (S8-R005). Port of `views/accounting/editglaccounting.html` + AccEditGLAccountController.
 */
@Component({
  selector: 'mifos-a-editglaccounting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './editglaccounting.html',
})
export class EditglaccountingComponent extends LegacyScreen {
  protected readonly controllerFn = AccEditGLAccountController;
  protected readonly controllerDeps = AccEditGLAccountControllerDeps;
}
