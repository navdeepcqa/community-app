import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { DynamicJson } from '../accounting.models';
import { Paginator } from '../paginator';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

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
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  /** Not set by the legacy controller (the column header reads it from the scope chain): always empty. */
  createdby: string | undefined;
  /** `filter:filterText` (no filter input on this page). */
  filterText: string | undefined;
  /** `this.formData` in the legacy `recreate()`: never set, so the request has no body. */
  formData: undefined;

  private readonly fetchFunction = (offset: number, limit: number, callback: (page: { pageItems: DynamicJson[] }) => void): void => {
    // the legacy fetch also called MainController's saveSC() (stores the unchanged search criteria)
    this.api.provisioningEntries({ offset, limit, locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat }).subscribe(callback);
  };

  entries = new Paginator<DynamicJson>(this.fetchFunction, 10);

  routeTo(id: number): void {
    this.nav.navigate('/viewprovisioningentry/' + id);
  }

  viewJournals(id: number): void {
    this.nav.navigate('/viewprovisioningjournalentry/' + id);
  }

  recreate(id: number): void {
    this.api.provisioningCommand('recreateprovisioningentry', { entryId: id }, this.formData).subscribe(() => this.nav.navigate('/viewprovisioningentry/' + id));
  }

  searchTransaction(): void {
    this.entries = new Paginator<DynamicJson>(this.fetchFunction, 10);
  }
}
