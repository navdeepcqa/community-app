import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loan/:loanId/editcharge/:id` (S6-R021). Port of editloancharge.html + EditLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-edit.component.html',
})
export class LoanChargeEditComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  @Input() id?: string;
  formData: Any = {};
  /** The legacy breadcrumb link is malformed (`{{loanId{{…}}`): AngularJS leaves the raw text in href and renders no label. */
  readonly brokenHref = "#/viewloanaccount/{{loanId{{'label.anchor.viewloanaccount' | translate}}";

  ngOnInit(): void {
    this.resourceFactory.loanResource
      .get({ resourceType: 'charges', loanId: this.loanId, resourceId: this.id, template: true })
      .subscribe((data: Any) => (this.formData = { amount: data.amount }));
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.resourceFactory.loanResource.put({ resourceType: 'charges', resourceId: this.id, loanId: this.loanId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewloanaccount/' + data.loanId);
    });
  }
}
