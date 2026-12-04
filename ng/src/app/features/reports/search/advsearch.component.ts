import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { LegacyDates, quiet } from '../reports-common';
import { AdHocClientResult, AdHocSearchQuery, AdHocSearchSummary, SearchApi, SearchTemplate } from './search.api';

/** The advanced search form (`formData`); checkbox values are the status codes (ng-true-value). */
export interface AdvSearchForm {
  loans?: string;
  allloans?: string | false;
  activeloans?: string | false;
  overpaidloans?: string | false;
  arrearloans?: string | false;
  closedloans?: string | false;
  writeoffloans?: string | false;
  loanProducts?: string[];
  offices?: string[];
  loandatetype?: string;
  loanfromdate?: Date | string;
  loantodate?: Date | string;
  percentagetype?: string;
  percentage?: string;
  minpercentage?: string;
  maxpercentage?: string;
  outstandingType?: string;
  outstandingamt?: string;
  minoutstandingamt?: string;
  maxoutstandingamt?: string;
  includeOutStandingAmountPercentage?: boolean;
  outStandingAmountPercentageCondition?: string;
  minOutStandingAmountPercentage?: string;
  maxOutStandingAmountPercentage?: string;
  outStandingAmountPercentage?: string;
  includeOutstandingAmount?: boolean;
  outstandingAmountCondition?: string;
  minOutstandingAmount?: string;
  maxOutstandingAmount?: string;
  outstandingAmount?: string;
}

type CsvRow = Record<string, unknown>;

const CSV_HEADER: CsvRow = {
  accountNo: 'Client AccountNo', client: 'Client', productId: 'Loan ProductId', product: 'Product',
  disbursedDate: 'Disbursed Date', disbursementAmount: 'Disbursement Amount', maturedDate: 'Matured Date',
  principalOutstanding: 'Principal Outstanding', principalRepaid: 'Principal Repaid', arrearsAmount: 'Arrears Amount',
  interestOutstanding: 'Interest Outstanding', interestRepaid: 'Interest Repaid',
};

/** `x != null && x != ""` (a loose comparison: 0 counts as empty, like the controller). */
function present(v: unknown): v is number {
  // eslint-disable-next-line eqeqeq
  return v != null && (v as unknown as string) != '';
}

/**
 * `#/advsearch` (S9-R015). Port of `views/search/advsearch.html` + AdHocQuerySearchController: loan status, products,
 * offices, date range and outstanding filters → POST /search/advance (summary per office/product); a summary row opens
 * the client details (POST /search/advance?clientInfo=true) with totals and a CSV export.
 */
@Component({
  selector: 'mifos-r-advsearch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './advsearch.html',
})
export class AdvsearchComponent implements OnInit {
  private readonly api = inject(SearchApi);
  private readonly dates = inject(LegacyDates);
  private readonly storage = inject(LocalStorageService);

  formData: AdvSearchForm = {};
  searchTemplate: SearchTemplate | undefined;
  showResults = false;
  showClientResults = false;
  showDateFields = false;
  filterText: string | undefined;
  searchResults: AdHocSearchSummary[] | undefined;
  clientResults: AdHocClientResult[] | undefined;
  csvData: CsvRow[] = [];
  formatteddisbursedDate: unknown;
  formattedmaturedDate: unknown;
  totalPrincipalOutstanding = 0;
  totaldisburementAmount = 0;
  totalPrincipalRepaid = 0;
  totalArrearsAmount = 0;
  totalInterestOutstanding = 0;
  totalInterestRepaid = 0;
  private adHocQuery: AdHocSearchQuery | undefined;

  ngOnInit(): void {
    quiet(this.api.template(), (data) => {
      this.searchTemplate = data;
      Object.assign(this.formData, {
        loanfromdate: new Date(),
        loantodate: new Date(),
        loandatetype: 'approvalDate',
        loans: 'loans',
        includeOutStandingAmountPercentage: true,
        outStandingAmountPercentageCondition: 'between',
        includeOutstandingAmount: true,
        outstandingAmountCondition: 'between',
      });
      this.showDateFields = true;
    });
  }

  updatePercentageType(): void {
    if (this.formData.percentagetype == 'between') {
      this.formData.percentage = undefined;
    } else {
      this.formData.minpercentage = undefined;
      this.formData.maxpercentage = undefined;
    }
  }

  updateOutstandingType(): void {
    if (this.formData.outstandingType == 'between') {
      this.formData.outstandingamt = undefined;
    } else {
      this.formData.minoutstandingamt = undefined;
      this.formData.maxoutstandingamt = undefined;
    }
  }

  updateLoanDateType(): void {
    const t = this.formData.loandatetype;
    this.showDateFields = t == 'approvalDate' || t == 'createdDate' || t == 'disbursalDate';
  }

  /** The request body, built in the same key order as the controller. */
  buildQuery(): AdHocSearchQuery {
    const f = this.formData;
    const q: AdHocSearchQuery = { locale: this.storage.languageCode(), dateFormat: 'yyyy-MM-dd' };
    if (f.loans) {
      (q.entities ??= []).push(f.loans);
    }
    for (const status of [f.allloans, f.activeloans, f.overpaidloans, f.arrearloans, f.closedloans, f.writeoffloans]) {
      if (status) {
        (q.loanStatus ??= []).push(status);
      }
    }
    if (f.loanProducts) {
      q.loanProducts = f.loanProducts;
    }
    if (f.offices) {
      q.offices = f.offices;
    }
    if (f.loandatetype) {
      q.loanDateOption = f.loandatetype;
      q.loanFromDate = this.dates.format(f.loanfromdate, q.dateFormat);
      q.loanToDate = this.dates.format(f.loantodate, q.dateFormat);
    }
    if (f.includeOutStandingAmountPercentage) {
      q.includeOutStandingAmountPercentage = f.includeOutStandingAmountPercentage;
      if (f.outStandingAmountPercentageCondition) {
        q.outStandingAmountPercentageCondition = f.outStandingAmountPercentageCondition;
        if (q.outStandingAmountPercentageCondition == 'between') {
          q.minOutStandingAmountPercentage = f.minOutStandingAmountPercentage;
          q.maxOutStandingAmountPercentage = f.maxOutStandingAmountPercentage;
        } else {
          q.outStandingAmountPercentage = f.outStandingAmountPercentage;
        }
      }
    }
    if (f.includeOutstandingAmount) {
      q.includeOutstandingAmount = f.includeOutstandingAmount;
      if (f.outstandingAmountCondition) {
        q.outstandingAmountCondition = f.outstandingAmountCondition;
        if (q.outstandingAmountCondition == 'between') {
          q.minOutstandingAmount = f.minOutstandingAmount;
          q.maxOutstandingAmount = f.maxOutstandingAmount;
        } else {
          q.outstandingAmount = f.outstandingAmount;
        }
      }
    }
    return q;
  }

  submit(): void {
    this.adHocQuery = this.buildQuery();
    quiet(this.api.advancedSearch(this.adHocQuery), (data) => {
      this.searchResults = data;
      this.showResults = true;
    });
  }

  routeTo(): void {
    quiet(this.api.advancedClientDetails(this.adHocQuery as AdHocSearchQuery), (data) => {
      this.clientResults = data;
      this.showResults = false;
      this.showClientResults = true;
      this.csvData = [{ ...CSV_HEADER }];
      for (const r of data) {
        if (r.disbursedDate != null) {
          this.formatteddisbursedDate = r.disbursedDate;
          r.disbursedDate = this.dates.format(new Date(r.disbursedDate as string), 'dd MMM  yyyy');
        }
        if (r.maturedDate != null) {
          this.formattedmaturedDate = r.maturedDate;
          r.maturedDate = this.dates.format(new Date(r.maturedDate as string), 'dd MMM  yyyy');
        }
        if (present(r.principalOutstanding)) this.totalPrincipalOutstanding += r.principalOutstanding;
        if (present(r.disbursementAmount)) this.totaldisburementAmount += r.disbursementAmount;
        if (present(r.principalRepaid)) this.totalPrincipalRepaid += r.principalRepaid;
        if (present(r.arrearsAmount)) this.totalArrearsAmount += r.arrearsAmount;
        if (present(r.interestOutstanding)) this.totalInterestOutstanding += r.interestOutstanding;
        if (present(r.interestRepaid)) this.totalInterestRepaid += r.interestRepaid;
        this.csvData.push(r as CsvRow);
      }
      this.csvData.push({
        total: 'Total', client: '', productId: '', product: '', disbursedDate: '',
        disbursementAmount: this.totaldisburementAmount, maturedDate: '', principalOutstanding: this.totalPrincipalOutstanding,
        principalRepaid: this.totalPrincipalRepaid, arrearsAmount: this.totalArrearsAmount,
        interestOutstanding: this.totalInterestOutstanding, interestRepaid: this.totalInterestRepaid,
      });
    });
  }

  cancel(): void {
    this.showResults = true;
    this.showClientResults = false;
  }
}
