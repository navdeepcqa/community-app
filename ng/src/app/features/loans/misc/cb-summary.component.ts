import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/creditBureauSummary/:id/:productId` (S6-R034). Port of creditbureausummary.html + CreditBureauSummaryController.js. */
@Component({
  selector: 'mifos-credit-bureau-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './cb-summary.component.html',
})
export class CreditBureauSummaryComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  @Input() productId?: string;
  creditBureauByLoanProduct: Any;
  cbId: Any;
  cbname: Any;
  lpId: Any;
  lpName: Any;
  cbactive: Any;
  cbsummary: Any;

  ngOnInit(): void {
    this.lpId = this.productId;
    this.resourceFactory.creditBureauByLoanProductId.get({ loanProductId: this.lpId }).subscribe((data: Any) => {
      this.creditBureauByLoanProduct = data;
      this.cbId = data.organisationCreditBureauId;
      this.cbname = data.alias;
      this.lpId = data.loanProductId;
      this.lpName = data.loanProductName;
      this.cbactive = data.isActive;
      this.cbsummary = data.creditbureauSummary;
    });
  }

  routeToCreditBureau(): void {
    if (this.cbsummary == '1 - THITSAWORKS - Myanmar' && this.cbactive == true) {
      this.location.path('/creditreport/thitsaworkCreditbureau/' + this.lpId + '/' + this.cbId);
    }
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.lpId);
  }
}
