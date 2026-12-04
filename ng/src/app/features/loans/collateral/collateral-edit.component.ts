import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanCollateralDetails, NamedOption } from '../loans.models';
import { LegacyFormat, ScreenNav, ngjsEq } from '../common/screen-support';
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
export class LoanCollateralEditComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  readonly ngjsEq = ngjsEq;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() loanId?: string;
  @Input() id?: string;
  formData: { collateralTypeId?: number; value?: number; description?: string; locale?: string } = {};
  collateralTypes: NamedOption[] | undefined;
  /** The legacy `formData` only exists once the collateral loaded (or a field was edited). */
  private loaded = false;

  get collateralId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.api.loanGet<LoanCollateralDetails>({ resourceType: 'collaterals', loanId: this.loanId, resourceId: this.id, template: true })
      .subscribe((data) => {
        this.loaded = true;
        this.formData = { collateralTypeId: data.type!.id, value: data.value, description: data.description };
        this.collateralTypes = data.allowedCollateralTypes;
      });
  }

  cancel(): void {
    this.nav.go('/viewloanaccount/' + this.loanId);
  }

  submit(): void {
    if (!this.loaded && Object.keys(this.formData).length === 0) {
      // baseline: `this.formData.locale = …` on an undefined formData throws, nothing is sent
      throw new TypeError("Cannot set properties of undefined (setting 'locale')");
    }
    this.formData.locale = this.fmt.locale;
    this.api.loanPut({ resourceType: 'collaterals', resourceId: this.id, loanId: this.loanId }, this.formData).subscribe((data) => {
      this.nav.go('/viewloanaccount/' + data.loanId);
    });
  }
}
