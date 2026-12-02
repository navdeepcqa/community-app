import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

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
export class CreditReportFetchComponent extends LegacyScreen implements OnInit {
  @Input() lpId?: string;
  @Input() cbId?: string;
  /** `$routeParams.productId` / `.id` (not part of these routes, so undefined like on the baseline). */
  @Input() productId?: string;
  @Input() id?: string;
  formData: Any = {};
  creditbureaus: Any[] = [];
  loanproductId: Any;
  creditbureauidvalue: Any;
  localcountry: Any = {};
  nrc: Any = null;
  accountid: Any;
  map: Any = {};
  thitnrc = '';
  thitsaworknrc: Any;
  creditchecks: Any;
  creditReportData: Any;
  info: Any;
  borrowerInfo: Any;
  NRC: Any;
  Name: Any;
  Dob: Any;
  Gender: Any;
  Address: Any;
  FatherName: Any;
  creditScores: Any;
  openAccounts: Any;
  closedAccounts: Any;
  creditBureauByLoanProduct: Any;
  loandetails: Any;
  private creditReportJson = '';

  ngOnInit(): void {
    this.creditbureauidvalue = this.cbId;
    this.accountid = this.rootScope('id');
    // the legacy controller overwrites routeParams.lpId with routeParams.productId
    this.loanproductId = this.productId;
    this.resourceFactory.creditBureauByLoanProductId.get({ loanProductId: this.loanproductId }).subscribe((data: Any) => {
      this.creditBureauByLoanProduct = data;
      this.cbId = data.organisationCreditBureauId;
      this.lpId = data.loanProductId;
    });
  }

  getcreditreport(): void {
    this.thitsaworknrc = this.thitnrc;
    this.resourceFactory.creditBureauGeneric
      .post(null, { loanProductID: this.loanproductId, NRC: this.thitsaworknrc, creditBureauID: this.creditbureauidvalue })
      .subscribe((data: Any) => {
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
        this.resourceFactory.saveCreditReport
          .post(null, { apiRequestBodyAsJson: this.creditReportJson, creditBureauId: this.creditbureauidvalue, nationalId: this.thitsaworknrc })
          .subscribe();
      });
  }

  cancel(): void {
    this.location.path('/creditBureauSummary/' + this.id + '/' + this.lpId);
  }
}

/** `angular.fromJson`: parses strings, returns other values unchanged. */
function fromJson(value: Any): Any {
  return typeof value === 'string' ? JSON.parse(value) : value;
}
