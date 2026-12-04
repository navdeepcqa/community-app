import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { GlAccount } from '../accounting.models';
import { JournalForm, JournalFormScreen } from './journal-form';

/** `#/journalentry` (S8-R008). Port of `journalentry_posting.html` + JournalEntryController. */
@Component({
  selector: 'mifos-a-journalentry-posting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './journalentry-posting.html',
})
export class JournalentryPostingComponent extends JournalFormScreen implements OnInit {
  formData: JournalForm = { crAccounts: [{}], dbAccounts: [{}] };
  creditaccounttemplate = false;
  debitaccounttemplate = false;
  glAccounts: GlAccount[] | undefined;

  ngOnInit(): void {
    this.api.glAccounts({ manualEntriesAllowed: true, usage: 1, disabled: false }).subscribe((data) => (this.glAccounts = data));
    this.loadOptions();
  }

  addCrAccount(): void {
    this.formData.crAccounts.push({});
  }

  removeCrAccount(index: number): void {
    this.formData.crAccounts.splice(index, 1);
  }

  addDebitAccount(): void {
    this.formData.dbAccounts.push({});
  }

  removeDebitAccount(index: number): void {
    this.formData.dbAccounts.splice(index, 1);
  }

  submit(): void {
    const je = this.entryHeader(false);
    je.credits = this.formData.crAccounts.map((row) => {
      const temp: { glAccountId?: number; amount?: number | string } = {};
      if (row.select) {
        temp.glAccountId = row.select.id;
      }
      temp.amount = row.crAmount;
      return temp;
    });
    je.debits = this.formData.dbAccounts.map((row) => {
      const temp: { glAccountId?: number; amount?: number | string } = {};
      if (row.select) {
        temp.glAccountId = row.select.id;
      }
      temp.amount = row.debitAmount;
      return temp;
    });
    this.post(je);
  }
}
