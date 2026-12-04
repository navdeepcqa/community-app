import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LoanAccount, LoanTransactionTemplate, NamedOption } from '../loans.models';
import { LegacyFormat, ScreenNav } from '../common/screen-support';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loanforeclosure/:id` (S6-R033). Port of loanforeclosure.html + LoanForeclosureController.js. */
@Component({
  selector: 'mifos-loan-foreclosure',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './foreclosure.component.html',
})
export class LoanForeclosureComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(LegacyFormat);
  protected readonly nav = inject(ScreenNav);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() id?: string;
  formData: {
    loanId?: string;
    transactionDate?: Date | string;
    outstandingPrincipalPortion?: number;
    outstandingInterestPortion?: number;
    interestAccruedAfterDeath?: number;
    outstandingFeeChargesPortion?: number;
    outstandingPenaltyChargesPortion?: number;
    foreClosureChargesPortion?: number;
    transactionAmount?: string;
    totalWaivedAmount?: string;
    note?: string;
  } = {};
  taskTypeName = 'Foreclosure';
  subTaskTypeName = 'Foreclosure';
  restrictDate = new Date();
  loandetails: LoanAccount | undefined;
  foreclosuredata: LoanTransactionTemplate = {};
  paymentTypes: NamedOption[] | undefined;
  foreclosureFormData: { transactionDate?: Date | string; locale: string; dateFormat: string; note?: string } | undefined;

  get accountId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.formData.loanId = this.id;
    this.formData.transactionDate = new Date();
    this.api.loanAccount({ loanId: this.id, associations: 'all' }).subscribe((data) => (this.loandetails = data));
    // scope.$watch('formData.transactionDate') fires once at start and on every change (template ngModelChange)
    this.retrieveLoanForeclosureTemplate();
  }

  retrieveLoanForeclosureTemplate(): void {
    this.api.transactionTemplate({
        loanId: this.id,
        command: 'foreclosure',
        transactionDate: this.fmt.date(this.formData.transactionDate, this.fmt.df),
        dateFormat: this.fmt.df,
        locale: this.fmt.locale,
      })
      .subscribe((data) => {
        this.foreclosuredata = data;
        this.formData.outstandingPrincipalPortion = data.principalPortion;
        this.formData.outstandingInterestPortion = data.interestPortion;
        if (data.unrecognizedIncomePortion) {
          this.formData.interestAccruedAfterDeath = data.unrecognizedIncomePortion;
        }
        this.formData.outstandingFeeChargesPortion = data.feeChargesPortion;
        this.formData.outstandingPenaltyChargesPortion = data.penaltyChargesPortion;
        this.formData.foreClosureChargesPortion = data.foreClosureChargesPortion;
        this.calculateTransactionAmount();
        this.paymentTypes = data.paymentTypeOptions;
      });
  }

  private numberFilter(value: number, fraction: number): string {
    return this.fmt.number(value, fraction);
  }

  calculateTransactionAmount(): void {
    let transactionAmount = 0;
    transactionAmount += parseFloat(String(this.foreclosuredata.principalPortion));
    transactionAmount += parseFloat(String(this.foreclosuredata.interestPortion));
    transactionAmount += parseFloat(String(this.foreclosuredata.feeChargesPortion));
    transactionAmount += parseFloat(String(this.foreclosuredata.penaltyChargesPortion));
    this.formData.transactionAmount = this.numberFilter(transactionAmount, 2).replace(/,/g, '');
  }

  reCalculateTransactionAmount(): void {
    this.calculateTransactionAmount();
    let transactionAmount = 0;
    transactionAmount += parseFloat(this.formData.transactionAmount as string);
    transactionAmount -= parseFloat(this.formData.totalWaivedAmount as string);
    this.formData.transactionAmount = this.numberFilter(transactionAmount, 2).replace(/,/g, '');
  }

  submit(): void {
    this.foreclosureFormData = {
      transactionDate: this.fmt.date(this.formData.transactionDate, this.fmt.df),
      locale: this.fmt.locale,
      dateFormat: this.fmt.df,
      note: this.formData.note,
    };
    this.api.transactionSave({ loanId: this.id, command: 'foreclosure' }, this.foreclosureFormData).subscribe(() => {
      this.nav.go('/viewloanaccount/' + this.id);
    });
  }

  cancel(): void {
    this.nav.go('/viewloanaccount/' + this.id);
  }
}
