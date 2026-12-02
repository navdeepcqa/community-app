import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loan/:loanId/editcollateral/:id` (S6-R018). Port of editloancollateral.html + EditLoanCollateralController.js. */
@Component({
  selector: 'mifos-loan-collateral-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './collateral-edit.component.html',
})
export class LoanCollateralEditComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  @Input() id?: string;
  formData: Any = {};
  collateralTypes: Any;

  get collateralId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.resourceFactory.loanResource
      .get({ resourceType: 'collaterals', loanId: this.loanId, resourceId: this.id, template: true })
      .subscribe((data: Any) => {
        this.formData = { collateralTypeId: data.type.id, value: data.value, description: data.description };
        this.collateralTypes = data.allowedCollateralTypes;
      });
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.resourceFactory.loanResource.put({ resourceType: 'collaterals', resourceId: this.id, loanId: this.loanId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewloanaccount/' + data.loanId);
    });
  }
}
