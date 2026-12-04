import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS, optionEq } from '../accounting-imports';
import { DynamicJson, NamedItem, ProvisioningEntry } from '../accounting.models';
import { Paginator } from '../paginator';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewprovisioningentry/:entryId` (S8-R020). Port of `ViewProvisioningEntry.html` + ViewProvisioningEntryController. */
@Component({
  selector: 'mifos-a-view-provisioning-entry',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './view-provisioning-entry.html',
})
export class ViewProvisioningEntryComponent implements OnInit {
  readonly entryId = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};
  charge: unknown[] = [];
  choice = 0;
  totalReservedAmount: number | undefined;
  formData: { officeId?: number; loanproductId?: number; categoryId?: number } = {};
  transactions: Paginator<DynamicJson> | undefined;
  offices: NamedItem[] | undefined;
  loanproducts: NamedItem[] | undefined;
  provisioningcategories: NamedItem[] | undefined;
  data: ProvisioningEntry | undefined;
  createdby: string | undefined;
  createdDate: number[] | undefined;
  isjournalEntriesCreated: boolean | undefined;

  private readonly fetchFunction = (offset: number, limit: number, callback: (page: { pageItems: DynamicJson[] }) => void): void => {
    const params: { entryId: string | null; offset: number; limit: number; officeId?: number; productId?: number; categoryId?: number } = {
      entryId: this.entryId(),
      offset,
      limit,
    };
    if (this.formData.officeId) {
      params.officeId = this.formData.officeId;
    }
    if (this.formData.loanproductId) {
      params.productId = this.formData.loanproductId;
    }
    if (this.formData.categoryId) {
      params.categoryId = this.formData.categoryId;
    }
    // the legacy fetch also called MainController's saveSC() (stores the unchanged search criteria)
    this.api.searchProvisioningEntries(params).subscribe(callback);
  };

  ngOnInit(): void {
    this.api.offices().subscribe((data) => (this.offices = data));
    this.api.loanProducts().subscribe((data) => (this.loanproducts = data));
    this.api.provisioningCategories().subscribe((data) => (this.provisioningcategories = data));
    this.api.provisioningEntry({ entryId: this.entryId() }).subscribe((data) => {
      this.data = data;
      this.createdby = data.createdUser;
      this.createdDate = data.createdDate;
      this.totalReservedAmount = data.reservedAmount;
      this.isjournalEntriesCreated = !data.journalEntry;
    });
    this.transactions = new Paginator<DynamicJson>(this.fetchFunction, 10);
  }

  searchTransaction(): void {
    this.transactions = new Paginator<DynamicJson>(this.fetchFunction, 10);
  }

  submit(): void {
    this.api.provisioningCommand('createjournalentry', { entryId: this.entryId() }, this.formData).subscribe(() => this.nav.navigate('/viewprovisioningentries/'));
  }
}
