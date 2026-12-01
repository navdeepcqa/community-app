import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccountingRuleController, AccountingRuleControllerDeps } from './accounting-rule.ctrl';

/**
 * `#/accounting_rules` (S8-R012). Port of `views/accounting/accounting_rules.html` + AccountingRuleController.
 */
@Component({
  selector: 'mifos-a-accounting-rules',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting-rules.html',
})
export class AccountingRulesComponent extends LegacyScreen {
  protected readonly controllerFn = AccountingRuleController;
  protected readonly controllerDeps = AccountingRuleControllerDeps;
}
