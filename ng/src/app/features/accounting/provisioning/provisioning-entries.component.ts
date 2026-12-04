import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LegacyFormat, ScreenNav } from '../../loans/common/screen-support';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { DynamicJson } from '../accounting.models';
import { Paginator } from '../paginator';

/** `#/viewprovisioningentries` (S8-R018). Port of `ProvisioningEntries.html` + ViewAllProvisoningEntriesController. */
@Component({
  selector: 'mifos-a-provisioning-entries',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './provisioning-entries.html',
})
export class ProvisioningEntriesComponent {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(ScreenNav);
  private readonly fmt = inject(LegacyFormat);
  /** Not set by the legacy controller (the column header reads it from the scope chain): always empty. */
  createdby: string | undefined;
  /** `filter:filterText` (no filter input on this page). */
  filterText: string | undefined;
  /** `this.formData` in the legacy `recreate()`: never set, so the request has no body. */
  formData: undefined;

  private readonly fetchFunction = (offset: number, limit: number, callback: (page: { pageItems: DynamicJson[] }) => void): void => {
    // the legacy fetch also called MainController's saveSC() (stores the unchanged search criteria)
    this.api.provisioningEntries({ offset, limit, locale: this.fmt.locale, dateFormat: this.fmt.df }).subscribe(callback);
  };

  entries = new Paginator<DynamicJson>(this.fetchFunction, 10);

  routeTo(id: number): void {
    this.nav.go('/viewprovisioningentry/' + id);
  }

  viewJournals(id: number): void {
    this.nav.go('/viewprovisioningjournalentry/' + id);
  }

  recreate(id: number): void {
    this.api.provisioningCommand('recreateprovisioningentry', { entryId: id }, this.formData).subscribe(() => this.nav.go('/viewprovisioningentry/' + id));
  }

  searchTransaction(): void {
    this.entries = new Paginator<DynamicJson>(this.fetchFunction, 10);
  }
}
