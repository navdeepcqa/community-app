import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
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
export class LoanForeclosureComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  formData: Any = {};
  taskTypeName = 'Foreclosure';
  subTaskTypeName = 'Foreclosure';
  restrictDate = new Date();
  loandetails: Any;
  foreclosuredata: Any;
  paymentTypes: Any;
  foreclosureFormData: Any;

  get accountId(): string | undefined {
    return this.id;
  }

  ngOnInit(): void {
    this.formData.loanId = this.id;
    this.formData.transactionDate = new Date();
    this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.id, associations: 'all' }).subscribe((data: Any) => (this.loandetails = data));
    // scope.$watch('formData.transactionDate') fires once at start and on every change (template ngModelChange)
    this.retrieveLoanForeclosureTemplate();
  }

  retrieveLoanForeclosureTemplate(): void {
    this.resourceFactory.loanTrxnsTemplateResource
      .get({
        loanId: this.id,
        command: 'foreclosure',
        transactionDate: this.dateFilter(this.formData.transactionDate, this.df),
        dateFormat: this.df,
        locale: this.localeCode,
      })
      .subscribe((data: Any) => {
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
    const $filter = this.bridge.get<(n: string) => (...a: Any[]) => string>('$filter');
    return $filter ? $filter('number')(value, fraction) : value.toLocaleString('en-US', { minimumFractionDigits: fraction, maximumFractionDigits: fraction });
  }

  calculateTransactionAmount(): void {
    let transactionAmount = 0;
    transactionAmount += parseFloat(this.foreclosuredata.principalPortion);
    transactionAmount += parseFloat(this.foreclosuredata.interestPortion);
    transactionAmount += parseFloat(this.foreclosuredata.feeChargesPortion);
    transactionAmount += parseFloat(this.foreclosuredata.penaltyChargesPortion);
    this.formData.transactionAmount = this.numberFilter(transactionAmount, 2).replace(/,/g, '');
  }

  reCalculateTransactionAmount(): void {
    this.calculateTransactionAmount();
    let transactionAmount = 0;
    transactionAmount += parseFloat(this.formData.transactionAmount);
    transactionAmount -= parseFloat(this.formData.totalWaivedAmount);
    this.formData.transactionAmount = this.numberFilter(transactionAmount, 2).replace(/,/g, '');
  }

  submit(): void {
    this.foreclosureFormData = {
      transactionDate: this.dateFilter(this.formData.transactionDate, this.df),
      locale: this.localeCode,
      dateFormat: this.df,
      note: this.formData.note,
    };
    this.resourceFactory.loanTrxnsResource.save({ loanId: this.id, command: 'foreclosure' }, this.foreclosureFormData).subscribe(() => {
      this.location.path('/viewloanaccount/' + this.id);
    });
  }

  cancel(): void {
    this.location.path('/viewloanaccount/' + this.id);
  }
}
