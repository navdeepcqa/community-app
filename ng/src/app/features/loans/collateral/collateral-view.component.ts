import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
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
export class LoanCollateralViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  @Input() collateralId?: string;
  collateral: Any;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.resourceFactory.loancollateralResource.get({ collateralId: this.collateralId }).subscribe((data: Any) => (this.collateral = data));
  }
}
