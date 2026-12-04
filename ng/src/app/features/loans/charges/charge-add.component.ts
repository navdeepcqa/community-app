import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanChargeOption } from '../loans.models';
import { LegacyFormat, ScreenNav, ngjsEq } from '../common/screen-support';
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
export class LoanChargeAddComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  readonly ngjsEq = ngjsEq;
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
    this.nav.go('/viewloanaccount/' + this.id);
  }

  submit(): void {
    this.formData.locale = this.fmt.locale;
    this.formData.dateFormat = this.fmt.df;
    if (this.chargeData!.chargeTimeType!.id == 2) {
      this.formData.dueDate = this.fmt.date(this.first.date, this.fmt.df);
    }
    this.api.loanSave({ resourceType: 'charges', loanId: this.id }, this.formData).subscribe((data) => {
      this.nav.go('/viewloanaccount/' + data.loanId);
    });
  }
}
