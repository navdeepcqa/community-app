import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { LoanProductsApi } from './loan-products.api';
import { LoanProduct } from './loan-product.model';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewloanproduct/:id` (S4-R032), ViewLoanProductController.js. */
@Component({
  selector: 'mifos-p-viewloanproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewloanproduct.html',
})
export class ViewloanproductComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(LoanProductsApi);
  private readonly nav = inject(NavigationService);

  loanproduct: LoanProduct | null = null;
  isAccountingEnabled = false;
  isAccrualAccountingEnabled = false;
  allowAttributeConfiguration = false;
  enableRates: boolean | undefined;
  amortization: boolean | undefined;
  arrearsTolerance: boolean | undefined;
  graceOnArrearsAging: boolean | undefined;
  interestCalcPeriod: boolean | undefined;
  interestMethod: boolean | undefined;
  graceOnPrincipalAndInterest: boolean | undefined;
  repaymentFrequency: boolean | undefined;
  transactionProcessingStrategy: boolean | undefined;

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((data) => {
      this.loanproduct = data;
      const rule = data.accountingRule?.id;
      this.isAccountingEnabled = rule == 2 || rule == 3 || rule == 4;
      this.isAccrualAccountingEnabled = rule == 3 || rule == 4;
      const overrides = data.allowAttributeOverrides;
      if (overrides != null) {
        this.amortization = overrides.amortizationType;
        this.arrearsTolerance = overrides.inArrearsTolerance;
        this.graceOnArrearsAging = overrides.graceOnArrearsAgeing;
        this.interestCalcPeriod = overrides.interestCalculationPeriodType;
        this.interestMethod = overrides.interestType;
        this.graceOnPrincipalAndInterest = overrides.graceOnPrincipalAndInterestPayment;
        this.repaymentFrequency = overrides.repaymentEvery;
        this.transactionProcessingStrategy = overrides.transactionProcessingStrategyId;
      }
      this.allowAttributeConfiguration = !!(
        this.amortization ||
        this.arrearsTolerance ||
        this.graceOnArrearsAging ||
        this.interestCalcPeriod ||
        this.interestMethod ||
        this.graceOnPrincipalAndInterest ||
        this.repaymentFrequency ||
        this.transactionProcessingStrategy == true
      );
      this.enableRates = data.isRatesEnabled;
    });
  }

  scrollto(link: string): void {
    this.nav.scrollTo(link);
  }
}
