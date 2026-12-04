import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { NamedItem } from '../accounting.models';
import { RuleFormScreen } from './rule-form';

/** `#/add_accrule` (S8-R014). Port of `add_acc_rule.html` + AccCreateRuleController. */
@Component({
  selector: 'mifos-a-add-acc-rule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './add-acc-rule.html',
})
export class AddAccRuleComponent extends RuleFormScreen implements OnInit {
  ngOnInit(): void {
    this.api.ruleTemplate().subscribe((data) => {
      this.glAccounts = data.allowedAccounts;
      this.offices = data.allowedOffices;
      this.creditTagOptions = data.allowedCreditTagOptions!;
      this.debitTagOptions = data.allowedDebitTagOptions!;
      this.formData.officeId = this.offices![0].id;
      this.formData.accountToCredit = this.glAccounts![0];
      this.formData.accountToDebit = this.glAccounts![1];
    });
  }

  submit(): void {
    // the add form selects GL account objects: send their id
    const body = this.ruleBody((a) => (a as NamedItem).id);
    this.api.createRule(body).subscribe((data) => this.nav.go('/viewaccrule/' + data.resourceId));
  }
}
