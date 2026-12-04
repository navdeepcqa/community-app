import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS, optionEq } from '../accounting-imports';
import { GlAccount, JournalEntry, NamedItem } from '../accounting.models';
import { Paginator } from '../paginator';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** `searchCriteria.journals`: transaction id, GL account, office, manual-only, from, to, loan id, savings id. */
type JournalCriteria = (string | number | boolean | Date | null | undefined)[];

/** `#/searchtransaction` (S8-R009; `?loanId=` / `?savingsId=` from the account pages). Port of `search_transaction.html` + SearchTransactionController. */
@Component({
  selector: 'mifos-a-search-transaction',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './search-transaction.html',
})
export class SearchTransactionComponent implements OnInit {
  /** `$location.search().loanId` / `.savingsId`. */
  readonly loanId = input<string | null>(null);
  readonly savingsId = input<string | null>(null);
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  private readonly criteriaStore = inject(SearchCriteriaService);
  private criteria: Record<string, unknown> = {};
  readonly cmp = optionEq;

  readonly filters = [
    { option: 'All', value: '' as string | boolean },
    { option: 'Manual Entries', value: true },
    { option: 'System Entries', value: false },
  ];
  isCollapsed = true;
  displayResults = false;
  transactions: Paginator<JournalEntry> | undefined;
  glAccounts: GlAccount[] = [];
  offices: NamedItem[] = [];
  date: { first?: Date | string | null; second?: Date | string | null } = {};
  formData: {
    transactionId?: string | null;
    glAccount?: number | null;
    officeId?: number | null;
    manualEntriesOnly?: boolean | string | null;
    loanaccountId?: string | null;
    savingsaccountId?: string | null;
  } = {};
  isValid: boolean | undefined;
  path: string | undefined;

  private journals(): JournalCriteria {
    return this.criteria['journals'] as JournalCriteria;
  }

  ngOnInit(): void {
    this.api.glAccounts({ manualEntriesAllowed: true, usage: 1, disabled: false }).subscribe((data) => (this.glAccounts = data));
    this.api.offices().subscribe((data) => (this.offices = data));

    this.criteria = this.criteriaStore.all();
    if (!this.criteria['journals']) {
      this.criteria['journals'] = [null, null, null, null, null, null];
      this.criteriaStore.save();
    }
    const j = this.journals();
    this.formData.transactionId = j[0] as string | null;
    this.formData.glAccount = j[1] as number | null;
    this.formData.officeId = j[2] as number | null;
    this.formData.manualEntriesOnly = j[3] as boolean | null;
    this.date.first = j[4] as string | null;
    this.date.second = j[5] as string | null;

    if (this.loanId() != null) {
      this.formData.loanaccountId = this.loanId();
      this.openResults();
      this.path = '#/viewloanaccount/' + this.formData.loanaccountId;
    }
    if (this.savingsId() != null) {
      this.formData.savingsaccountId = this.savingsId();
      this.openResults();
      this.path = '#/viewsavingaccount/' + this.formData.savingsaccountId;
    }
  }

  private openResults(): void {
    this.displayResults = true;
    this.transactions = new Paginator<JournalEntry>(this.fetchFunction, 14);
    this.isCollapsed = false;
    this.isValid = true;
  }

  private readonly fetchFunction = (offset: number, limit: number, callback: (page: { pageItems: JournalEntry[] }) => void): void => {
    const reqFirstDate = this.fmt.dateOrValue(this.date.first, this.fmt.dateFormat);
    const reqSecondDate = this.fmt.dateOrValue(this.date.second, this.fmt.dateFormat);
    const f = this.formData;
    const j = this.journals();
    const params: Record<string, string | number | boolean | Date | null | undefined> = {
      offset,
      limit,
      locale: this.fmt.localeCode,
      dateFormat: this.fmt.dateFormat,
    };
    if (f.transactionId) {
      params['transactionId'] = f.transactionId;
      j[0] = params['transactionId'];
    } else j[0] = null;
    if (f.glAccount) {
      params['glAccountId'] = f.glAccount;
      j[1] = params['glAccountId'];
    } else j[1] = null;
    if (f.officeId) {
      params['officeId'] = f.officeId;
      j[2] = params['officeId'];
    } else j[2] = null;
    if (f.manualEntriesOnly == true || f.manualEntriesOnly == false) {
      params['manualEntriesOnly'] = f.manualEntriesOnly as boolean;
      j[3] = params['manualEntriesOnly'];
    } else j[3] = null;
    if (this.date.first) {
      params['fromDate'] = reqFirstDate as string;
      j[4] = params['fromDate'];
    } else j[4] = null;
    if (this.date.second) {
      params['toDate'] = reqSecondDate as string;
      j[5] = params['toDate'];
    } else j[5] = null;
    if (f.loanaccountId) {
      params['loanId'] = f.loanaccountId;
      j[6] = params['loanId'];
    } else j[6] = null;
    if (f.savingsaccountId) {
      params['savingsId'] = f.savingsaccountId;
      j[7] = params['savingsId'];
    } else j[7] = null;
    this.criteriaStore.save();
    this.api.searchJournalEntries(params).subscribe(callback);
  };

  routeTo(id: string | undefined): void {
    this.nav.navigate('/viewtransactions/' + id);
  }

  clearFilters(): void {
    this.formData.transactionId = null;
    this.formData.glAccount = null;
    chosenLabel('glAccounts_chosen', 'Select Account name Or Code');
    this.formData.officeId = null;
    chosenLabel('offices_chosen', 'Select office');
    this.formData.manualEntriesOnly = null;
    chosenLabel('filters_chosen', 'Select filter');
    this.date.first = null;
    this.date.second = null;
    this.formData.loanaccountId = null;
    this.formData.savingsaccountId = null;
  }

  searchTransaction(): void {
    this.displayResults = true;
    this.transactions = new Paginator<JournalEntry>(this.fetchFunction, 14);
    this.isCollapsed = false;
  }
}

/** The legacy controller resets the Chosen widgets' visible labels directly in the DOM. */
function chosenLabel(id: string, text: string): void {
  (document.getElementById(id)!.childNodes[0].childNodes[0] as HTMLElement).innerHTML = text;
}
