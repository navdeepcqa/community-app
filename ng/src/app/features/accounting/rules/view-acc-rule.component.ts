import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { ViewAccRuleController, ViewAccRuleControllerDeps } from './view-acc-rule.ctrl';

/**
 * `#/viewaccrule/:id` (S8-R013). Port of `views/accounting/view_acc_rule.html` + ViewAccRuleController.
 */
@Component({
  selector: 'mifos-a-view-acc-rule',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-acc-rule.html',
})
export class ViewAccRuleComponent extends LegacyScreen {
  protected readonly controllerFn = ViewAccRuleController;
  protected readonly controllerDeps = ViewAccRuleControllerDeps;
}
