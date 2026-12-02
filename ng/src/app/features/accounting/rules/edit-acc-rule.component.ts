import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccEditRuleController, AccEditRuleControllerDeps } from './acc-edit-rule.ctrl';

/**
 * `#/editaccrule/:id` (S8-R015). Port of `views/accounting/edit_acc_rule.html` + AccEditRuleController.
 */
@Component({
  selector: 'mifos-a-edit-acc-rule',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './edit-acc-rule.html',
})
export class EditAccRuleComponent extends LegacyScreen {
  protected readonly controllerFn = AccEditRuleController;
  protected readonly controllerDeps = AccEditRuleControllerDeps;
}
