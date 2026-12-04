import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { NamedOption } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/addcollateral/:id` (S6-R017). Port of addloancollateral.html + AddLoanCollateralController.js. */
@Component({
  selector: 'mifos-loan-collateral-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './collateral-add.component.html',
})
export class LoanCollateralAddComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  collateralTypes: NamedOption[] = [];
  formData: { collateralTypeId?: number; value?: number; description?: string; locale?: string } = {};

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.api.loanCollateralTemplate({ loanId: this.id }).subscribe((data) => {
      this.collateralTypes = data.allowedCollateralTypes!;
      this.formData.collateralTypeId = data.allowedCollateralTypes![0].id;
    });
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.api.loanSave({ resourceType: 'collaterals', loanId: this.id }, this.formData).subscribe((data) => {
      this.nav.navigate('/loan/' + data.loanId + '/viewcollateral/' + data.resourceId);
    });
  }
}
