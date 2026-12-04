import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { JournalForm, JournalFormScreen, JournalRule } from './journal-form';

/** `#/freqposting` (S8-R006). Port of `freqposting.html` + AccFreqPostingController. */
@Component({
  selector: 'mifos-a-freqposting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './freqposting.html',
})
export class FreqpostingComponent extends JournalFormScreen implements OnInit {
  formData: JournalForm = { crAccounts: [], dbAccounts: [] };
  allowCreditEntries = true;
  allowDebitEntries = true;
  rules: JournalRule[] | undefined;
  rule: JournalRule | undefined;

  ngOnInit(): void {
    this.api.rulesWithAssociations({ associations: 'all' }).subscribe((data) => (this.rules = data as JournalRule[]));
    this.loadOptions();
  }

  /** Rule changed: one empty credit and debit row, and multiple rows only where the rule allows them. */
  resetCrAndDb(rule: JournalRule | undefined): void {
    this.rule = rule;
    this.formData.crAccounts = [{}];
    this.formData.dbAccounts = [{}];
    this.allowDebitEntries = !!rule!.allowMultipleDebitEntries;
    this.allowCreditEntries = !!rule!.allowMultipleCreditEntries;
  }

  addCrAccount(): void {
    this.errorcreditevent = false;
    this.formData.crAccounts.push({});
    this.formData.crAmountTemplate = undefined;
    if (this.formData.rule && !this.formData.rule.allowMultipleCreditEntries) {
      this.allowCreditEntries = false;
    }
  }

  removeCrAccount(index: number): void {
    this.formData.crAccounts.splice(index, 1);
    if (this.formData.crAccounts.length == 0) {
      this.allowCreditEntries = true;
    }
  }

  addDebitAccount(): void {
    this.errordebitevent = false;
    this.formData.dbAccounts.push({});
    this.formData.debitAmountTemplate = undefined;
    if (this.formData.rule && !this.formData.rule.allowMultipleDebitEntries) {
      this.allowDebitEntries = false;
    }
  }

  removeDebitAccount(index: number): void {
    this.formData.dbAccounts.splice(index, 1);
    if (this.formData.dbAccounts.length == 0) {
      this.allowDebitEntries = true;
    }
  }

  submit(): void {
    const je = this.entryHeader(true);
    // the legacy loops read `.select.id` without a check (a row without an account throws, nothing is sent)
    je.credits = this.formData.crAccounts.map((row) => ({ glAccountId: row.select!.id, amount: row.crAmount }));
    je.debits = this.formData.dbAccounts.map((row) => ({ glAccountId: row.select!.id, amount: row.debitAmount }));
    this.post(je);
  }
}
