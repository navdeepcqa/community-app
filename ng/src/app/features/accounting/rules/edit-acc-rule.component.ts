import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { RuleFormScreen } from './rule-form';

/** `#/editaccrule/:id` (S8-R015). Port of `edit_acc_rule.html` + AccEditRuleController. */
@Component({
  selector: 'mifos-a-edit-acc-rule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './edit-acc-rule.html',
})
export class EditAccRuleComponent extends RuleFormScreen implements OnInit {
  readonly id = input<string | null>(null);
  accountingRuleId: number | undefined;

  ngOnInit(): void {
    this.offices = [];
    this.api.rule({ accountingRuleId: this.id(), template: true }).subscribe((data) => {
      this.glAccounts = data.allowedAccounts;
      this.offices = data.allowedOffices;
      this.creditTagOptions = data.allowedCreditTagOptions!;
      this.debitTagOptions = data.allowedDebitTagOptions!;
      this.accountingRuleId = data.id;
      this.formData.name = data.name;
      this.formData.officeId = data.officeId;
      this.formData.description = data.description;
      for (const office of data.allowedOffices ?? []) {
        if (data.officeId == office.id) {
          this.formData.office = office.id;
        }
      }
      if (data.creditAccounts) {
        // an account rule has exactly one credit account
        this.formData.accountToCredit = data.creditAccounts[0].id;
        this.creditRuleType = 'Account';
      } else {
        this.formData.creditTags = [];
        this.creditRuleType = 'tags';
        this.formData.allowMultipleCreditEntries = data.allowMultipleCreditEntries;
        for (const t of data.creditTags ?? []) {
          this.formData.creditTags.push(t.tag);
        }
      }
      if (data.debitAccounts) {
        this.formData.accountToDebit = data.debitAccounts[0].id;
        this.debitRuleType = 'Account';
      } else {
        this.formData.debitTags = [];
        this.debitRuleType = 'tags';
        this.formData.allowMultipleDebitEntries = data.allowMultipleDebitEntries;
        for (const t of data.debitTags ?? []) {
          this.formData.debitTags.push(t.tag);
        }
      }
    });
  }

  submit(): void {
    // the edit form binds the GL account ids directly
    const body = this.ruleBody((a) => a as number);
    this.api.updateRule({ accountingRuleId: this.id() }, body).subscribe((data) => this.nav.go('/viewaccrule/' + data.resourceId));
  }
}
