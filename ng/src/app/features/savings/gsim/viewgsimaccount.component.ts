import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { ViewGSIMaccountController, ViewGSIMaccountControllerDeps } from './view-gsimaccount.ctrl';

/**
 * `#/viewgsimaccount/:groupId/:gsimAccountNumber` (S7-R007). Port of `views/savings/viewgsimaccount.html` + ViewGSIMaccountController.
 */
@Component({
  selector: 'mifos-v-savings-viewgsimaccount',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './viewgsimaccount.html',
})
export class ViewgsimaccountComponent extends LegacyScreen {
  protected readonly controllerFn = ViewGSIMaccountController;
  protected readonly controllerDeps = ViewGSIMaccountControllerDeps;
}
