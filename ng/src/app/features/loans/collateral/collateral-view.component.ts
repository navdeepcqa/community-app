import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { LoanCollateral } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loan/:id/viewcollateral/:collateralId` (S6-R019). Port of viewloancollateraldata.html + ViewLoanCollateralDataController.js. */
@Component({
  selector: 'mifos-loan-collateral-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './collateral-view.component.html',
})
export class LoanCollateralViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  @Input() collateralId?: string;
  collateral: DynamicJson;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.api.loanCollateral({ collateralId: this.collateralId }).subscribe((data) => (this.collateral = data));
  }
}
