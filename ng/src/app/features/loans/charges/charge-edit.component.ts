import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanCharge } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/loan/:loanId/editcharge/:id` (S6-R021). Port of editloancharge.html + EditLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-edit.component.html',
})
export class LoanChargeEditComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() id?: string;
  formData: { amount?: number; locale?: string } = {};
  /** The legacy breadcrumb link is malformed (`{{loanId{{…}}`): AngularJS leaves the raw text in href and renders no label. */
  readonly brokenHref = "#/viewloanaccount/{{loanId{{'label.anchor.viewloanaccount' | translate}}";

  ngOnInit(): void {
    this.api.loanGet<LoanCharge>({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id, template: true })
      .subscribe((data) => (this.formData = { amount: data.amount }));
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.api.loanPut({ resourceType: 'charges', resourceId: this.id, loanId: this.loanId }, this.formData).subscribe((data) => {
      this.nav.navigate('/viewloanaccount/' + data.loanId);
    });
  }
}
