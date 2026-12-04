import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { CreditBureauProductConfig } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/creditBureauSummary/:id/:productId` (S6-R034). Port of creditbureausummary.html + CreditBureauSummaryController.js. */
@Component({
  selector: 'mifos-credit-bureau-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './cb-summary.component.html',
})
export class CreditBureauSummaryComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  @Input() id?: string;
  @Input() productId?: string;
  creditBureauByLoanProduct: CreditBureauProductConfig | undefined;
  cbId: DynamicJson;
  cbname: string | undefined;
  lpId: DynamicJson;
  lpName: string | undefined;
  cbactive: boolean | undefined;
  cbsummary: string | undefined;

  ngOnInit(): void {
    this.lpId = this.productId;
    this.api.creditBureauForProduct({ loanProductId: this.lpId }).subscribe((data) => {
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
      this.nav.navigate('/creditreport/thitsaworkCreditbureau/' + this.lpId + '/' + this.cbId);
    }
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.lpId);
  }
}
