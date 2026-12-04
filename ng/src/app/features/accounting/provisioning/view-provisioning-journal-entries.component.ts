import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { JournalEntry } from '../accounting.models';
import { Paginator } from '../paginator';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewprovisioningjournalentry/:entryId` (S8-R021). Port of `ViewProvisioningJournalEntries.html` + ViewProvisioningJournalEntriesController. */
@Component({
  selector: 'mifos-a-view-provisioning-journal-entries',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-provisioning-journal-entries.html',
})
export class ViewProvisioningJournalEntriesComponent implements OnInit {
  readonly entryId = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  charge: unknown[] = [];
  choice = 0;
  transactions: Paginator<JournalEntry> | undefined;
  displayResults: boolean | undefined;
  /** Not set by the legacy controller: always empty. */
  createdby: string | undefined;
  /** `this.formData` in the legacy `submit()`: never set, so the request has no body. */
  formData: undefined;

  ngOnInit(): void {
    this.transactions = new Paginator<JournalEntry>((offset, limit, callback) => {
      // the legacy fetch also called MainController's saveSC() (stores the unchanged search criteria)
      this.api.provisioningJournals({ entryId: this.entryId(), offset, limit }).subscribe(callback);
    }, 10);
    this.displayResults = true;
  }

  /** Rows call `routeTo(transactionId)`, which the legacy controller does not define: nothing happens. */
  routeTo(_transactionId: string | undefined): void {
    /* as on the baseline */
  }

  submit(): void {
    this.api.provisioningCommand('createjournalentry', { entryId: this.entryId() }, this.formData).subscribe(() => this.nav.navigate('/viewprovisioningentries/'));
  }
}
