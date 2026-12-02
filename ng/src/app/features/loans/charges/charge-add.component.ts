import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/addloancharge/:id` (S6-R016). Port of addloancharge.html + AddLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-add.component.html',
})
export class LoanChargeAddComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  charges: Any[] = [];
  formData: Any = {};
  isCollapsed = true;
  first: Any = { date: new Date() };
  chargeData: Any;
  minDate: Any = undefined;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.resourceFactory.loanChargeTemplateResource.get({ loanId: this.id }).subscribe((data: Any) => (this.charges = data.chargeOptions));
  }

  selectCharge(chargeId: Any): void {
    for (const i in this.charges) {
      if (this.charges[i].id == chargeId) {
        this.isCollapsed = false;
        this.chargeData = this.charges[i];
        this.formData.amount = this.charges[i].amount;
      }
    }
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.formData.dateFormat = this.df;
    if (this.chargeData.chargeTimeType.id == 2) {
      this.formData.dueDate = this.dateFilter(this.first.date, this.df);
    }
    this.resourceFactory.loanResource.save({ resourceType: 'charges', loanId: this.id }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewloanaccount/' + data.loanId);
    });
  }
}
