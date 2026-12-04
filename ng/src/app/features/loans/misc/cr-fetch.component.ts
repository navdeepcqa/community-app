import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { CreditBureauProductConfig, LoanAccount } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { NavigationService } from '../../../core/navigation.service';

/**
 * The credit bureau report (`creditBureauReportData`) is the bureau's own JSON (ThitsaWorks): its sections are
 * strings or objects whose fields depend on the bureau, so they stay dynamic.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BureauJson = any;

/**
 * Routes `#/creditreport/thitsaworkCreditbureau/:cbId` and `#/creditreport/thitsaworkCreditbureau/:lpId/:cbId`
 * (S6-R035/R036). Port of creditReportFetch_ThitsaWorks.html + CreditReportFetchThitsaWorksController.js.
 */
@Component({
  selector: 'mifos-credit-report-fetch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './cr-fetch.component.html',
})
export class CreditReportFetchComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() lpId?: string;
  @Input() cbId?: string;
  /** `$routeParams.productId` / `.id` (not part of these routes, so undefined like on the baseline). */
  @Input() productId?: string;
  @Input() id?: string;
  formData: Record<string, never> = {};
  creditbureaus: unknown[] = [];
  loanproductId: string | undefined;
  creditbureauidvalue: string | undefined;
  localcountry: Record<string, never> = {};
  nrc: string | null = null;
  accountid: undefined;
  map: Record<string, never> = {};
  thitnrc = '';
  thitsaworknrc: string | undefined;
  creditchecks: BureauJson;
  creditReportData: BureauJson;
  info: BureauJson;
  borrowerInfo: BureauJson;
  NRC: BureauJson;
  Name: BureauJson;
  Dob: BureauJson;
  Gender: BureauJson;
  Address: BureauJson;
  FatherName: BureauJson;
  creditScores: BureauJson;
  openAccounts: BureauJson;
  closedAccounts: BureauJson;
  creditBureauByLoanProduct: CreditBureauProductConfig | undefined;
  loandetails: LoanAccount | undefined;
  private creditReportJson = '';

  ngOnInit(): void {
    this.creditbureauidvalue = this.cbId;
    // `$rootScope.id` is never set anywhere in the app: always undefined
    this.accountid = undefined;
    // the legacy controller overwrites routeParams.lpId with routeParams.productId
    this.loanproductId = this.productId;
    this.api.creditBureauForProduct({ loanProductId: this.loanproductId }).subscribe((data) => {
      this.creditBureauByLoanProduct = data;
      this.cbId = data.organisationCreditBureauId as unknown as string;
      this.lpId = data.loanProductId as unknown as string;
    });
  }

  getcreditreport(): void {
    this.thitsaworknrc = this.thitnrc;
    this.api.creditReport<BureauJson>({}, { loanProductID: this.loanproductId, NRC: this.thitsaworknrc, creditBureauID: this.creditbureauidvalue })
      .subscribe((data: BureauJson) => {
        this.creditchecks = data.creditBureauReportData;
        this.creditReportJson = JSON.stringify(this.creditchecks);
        this.creditReportData = fromJson(this.creditchecks);
        this.info = this.creditchecks.borrowerInfo;
        this.borrowerInfo = fromJson(this.creditchecks.borrowerInfo);
        this.NRC = this.borrowerInfo.NRC;
        this.Name = this.borrowerInfo.Name;
        this.Dob = this.borrowerInfo.DOB;
        this.Gender = this.borrowerInfo.Gender;
        this.Address = this.borrowerInfo.Address;
        this.FatherName = this.borrowerInfo.FatherName;
        this.creditScores = fromJson(this.creditchecks.creditScore);
        const active = this.creditchecks.openAccounts.toString().replace(/^\|\$/, '');
        this.openAccounts = fromJson('[' + active + ']');
        const paid = this.creditchecks.closedAccounts.toString().replace(/^\|\$/, '');
        this.closedAccounts = fromJson('[' + paid + ']');
        this.api.saveCreditReport({}, { apiRequestBodyAsJson: this.creditReportJson, creditBureauId: this.creditbureauidvalue, nationalId: this.thitsaworknrc })
          .subscribe();
      });
  }

  cancel(): void {
    this.nav.navigate('/creditBureauSummary/' + this.id + '/' + this.lpId);
  }
}

/** `angular.fromJson`: parses strings, returns other values unchanged. */
function fromJson(value: BureauJson): BureauJson {
  return typeof value === 'string' ? JSON.parse(value) : value;
}
