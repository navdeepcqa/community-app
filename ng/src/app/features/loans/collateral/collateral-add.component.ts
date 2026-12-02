import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/addcollateral/:id` (S6-R017). Port of addloancollateral.html + AddLoanCollateralController.js. */
@Component({
  selector: 'mifos-loan-collateral-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './collateral-add.component.html',
})
export class LoanCollateralAddComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  collateralTypes: Any[] = [];
  formData: Any = {};

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.resourceFactory.loanCollateralTemplateResource.get({ loanId: this.id }).subscribe((data: Any) => {
      this.collateralTypes = data.allowedCollateralTypes;
      this.formData.collateralTypeId = data.allowedCollateralTypes[0].id;
    });
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.resourceFactory.loanResource.save({ resourceType: 'collaterals', loanId: this.id }, this.formData).subscribe((data: Any) => {
      this.location.path('/loan/' + data.loanId + '/viewcollateral/' + data.resourceId);
    });
  }
}
