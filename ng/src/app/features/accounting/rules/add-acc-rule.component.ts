import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccCreateRuleController, AccCreateRuleControllerDeps } from './acc-create-rule.ctrl';

/**
 * `#/add_accrule` (S8-R014). Port of `views/accounting/add_acc_rule.html` + AccCreateRuleController.
 */
@Component({
  selector: 'mifos-a-add-acc-rule',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './add-acc-rule.html',
})
export class AddAccRuleComponent extends LegacyScreen {
  protected readonly controllerFn = AccCreateRuleController;
  protected readonly controllerDeps = AccCreateRuleControllerDeps;
}
