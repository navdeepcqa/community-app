import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanChargeOption } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/addloancharge/:id` (S6-R016). Port of addloancharge.html + AddLoanChargeController.js. */
@Component({
  selector: 'mifos-loan-charge-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './charge-add.component.html',
})
export class LoanChargeAddComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  charges: LoanChargeOption[] = [];
  formData: { chargeId?: number; amount?: number; locale?: string; dateFormat?: string; dueDate?: Date | string } = {};
  isCollapsed = true;
  first: { date?: Date } = { date: new Date() };
  chargeData: LoanChargeOption | undefined;
  minDate: Date | undefined = undefined;

  get loanId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.api.loanChargeTemplate({ loanId: this.id }).subscribe((data) => (this.charges = data.chargeOptions ?? []));
  }

  selectCharge(chargeId: number | null | undefined): void {
    for (const i in this.charges) {
      if (this.charges[i].id == chargeId) {
        this.isCollapsed = false;
        this.chargeData = this.charges[i];
        this.formData.amount = this.charges[i].amount;
      }
    }
  }

  cancel(): void {
    this.nav.navigate('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    if (this.chargeData!.chargeTimeType!.id == 2) {
      this.formData.dueDate = this.fmt.dateOrValue(this.first.date, this.fmt.dateFormat);
    }
    this.api.loanSave({ resourceType: 'charges', loanId: this.id }, this.formData).subscribe((data) => {
      this.nav.navigate('/viewloanaccount/' + data.loanId);
    });
  }
}
