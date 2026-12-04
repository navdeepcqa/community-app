import { AccountingMappingOptions, ApiDate, ChargeSummary, CurrencyOption, FormValue, NamedOption } from '../common/product-http';

/** Scalar values of the loan product payload. */
export type Scalar = string | number | boolean | null;

/** An enum / option entry (`{id, code, value}`; accounts and products also carry `name`). */
export interface Lookup {
  id?: number;
  code?: string;
  value?: string;
  name?: string;
  displaySymbol?: string;
  glCode?: string;
}

export type LoanCharge = ChargeSummary;

export interface LoanRate {
  id?: number;
  name?: string;
  percentage: number;
  active?: boolean;
  productApply?: string;
}

/** The "allow overriding select attributes" flags (`allowAttributeOverrides`). */
export type AttributeOverride =
  | 'amortizationType'
  | 'interestType'
  | 'transactionProcessingStrategyId'
  | 'interestCalculationPeriodType'
  | 'inArrearsTolerance'
  | 'repaymentEvery'
  | 'graceOnPrincipalAndInterestPayment'
  | 'graceOnArrearsAgeing';

/** A borrower cycle variation row (principal, interest rate or number of repayments). */
export interface BorrowerCycleVariation {
  id?: number;
  borrowerCycleNumber?: FormValue;
  valueConditionType?: FormValue;
  minValue?: FormValue;
  defaultValue?: FormValue;
  maxValue?: FormValue;
}

/**
 * A loan product (`GET /loanproducts/:id?template=true`) or the loan product template (`GET /loanproducts/template`):
 * the fields and option lists the loan product screens read.
 */
export interface LoanProduct {
  fundId?: number;
  transactionProcessingStrategyId?: Scalar;
  floatingRateId?: number;
  isRatesEnabled?: boolean;
  ratesEnabled?: boolean;
  rates?: LoanRate[];
  rateOptions?: LoanRate[];
  floatingRateOptions?: Lookup[];
  paymentTypeOptions?: NamedOption[];
  graceOnInterestPayment?: Scalar;
  /** Read by the create wizard's variation selects under this (misspelt) name, which Fineract never sends. */
  ValueConditionTypeOptions?: Lookup[];
  penaltyOptions?: LoanCharge[];
  accountingMappingOptions?: AccountingMappingOptions;
  allowAttributeOverrides?: Record<AttributeOverride, boolean> | null;
  name?: Scalar;
  id?: number;
  description?: Scalar;
  shortName?: Scalar;
  fundName?: Scalar;
  startDate?: ApiDate;
  closeDate?: ApiDate;
  includeInBorrowerCycle?: boolean;
  currency?: CurrencyOption;
  installmentAmountInMultiplesOf?: Scalar;
  useBorrowerCycle?: boolean;
  principal?: Scalar;
  minPrincipal?: Scalar;
  maxPrincipal?: Scalar;
  numberOfRepayments?: Scalar;
  minNumberOfRepayments?: Scalar;
  maxNumberOfRepayments?: Scalar;
  repaymentEvery?: Scalar;
  repaymentFrequencyType?: Lookup;
  isLinkedToFloatingInterestRates?: boolean;
  interestRatePerPeriod?: Scalar;
  minInterestRatePerPeriod?: Scalar;
  maxInterestRatePerPeriod?: Scalar;
  interestRateFrequencyType?: Lookup;
  floatingRateName?: Scalar;
  interestRateDifferential?: Scalar;
  isFloatingInterestRateCalculationAllowed?: boolean;
  defaultDifferentialLendingRate?: Scalar;
  minDifferentialLendingRate?: Scalar;
  maxDifferentialLendingRate?: Scalar;
  principalVariationsForBorrowerCycle?: {
    valueConditionType?: Lookup;
    borrowerCycleNumber?: Scalar;
    minValue?: Scalar;
    defaultValue?: Scalar;
    maxValue?: Scalar;
    id?: number;
  }[];
  numberOfRepaymentVariationsForBorrowerCycle?: {
    valueConditionType?: Lookup;
    borrowerCycleNumber?: Scalar;
    minValue?: Scalar;
    defaultValue?: Scalar;
    maxValue?: Scalar;
    id?: number;
  }[];
  interestRateVariationsForBorrowerCycle?: {
    valueConditionType?: Lookup;
    borrowerCycleNumber?: Scalar;
    minValue?: Scalar;
    defaultValue?: Scalar;
    maxValue?: Scalar;
    id?: number;
  }[];
  minimumDaysBetweenDisbursalAndFirstRepayment?: Scalar;
  amortizationType?: Lookup;
  interestType?: Lookup;
  isEqualAmortization?: boolean;
  fixedPrincipalPercentagePerInstallment?: Scalar;
  interestCalculationPeriodType?: Lookup;
  allowPartialPeriodInterestCalcualtion?: boolean;
  inArrearsTolerance?: Scalar;
  transactionProcessingStrategyName?: Scalar;
  graceOnPrincipalPayment?: Scalar;
  graceOnInterestCharged?: Scalar;
  graceOnArrearsAgeing?: Scalar;
  overdueDaysForNPA?: Scalar;
  accountMovesOutOfNPAOnlyOnArrearsCompletion?: boolean;
  daysInYearType?: Lookup;
  daysInMonthType?: Lookup;
  principalThresholdForLastInstallment?: Scalar;
  canDefineInstallmentAmount?: boolean;
  allowVariableInstallments?: boolean;
  minimumGap?: Scalar;
  maximumGap?: Scalar;
  canUseForTopup?: boolean;
  isInterestRecalculationEnabled?: boolean;
  interestRecalculationData?: {
    rescheduleStrategyType?: Lookup;
    preClosureInterestCalculationStrategy?: Lookup;
    interestRecalculationCompoundingType?: Lookup;
    recalculationCompoundingFrequencyType?: Lookup;
    recalculationCompoundingFrequencyWeekday?: Lookup;
    recalculationCompoundingFrequencyOnDay?: Scalar;
    recalculationCompoundingFrequencyNthDay?: Lookup;
    recalculationCompoundingFrequencyInterval?: Scalar;
    recalculationRestFrequencyType?: Lookup;
    recalculationRestFrequencyWeekday?: Lookup;
    recalculationRestFrequencyOnDay?: Scalar;
    recalculationRestFrequencyNthDay?: Lookup;
    recalculationRestFrequencyInterval?: Scalar;
    isArrearsBasedOnOriginalSchedule?: boolean;
  };
  holdGuaranteeFunds?: boolean;
  productGuaranteeData?: {
    mandatoryGuarantee?: Scalar;
    minimumGuaranteeFromOwnFunds?: Scalar;
    minimumGuaranteeFromGuarantor?: Scalar;
  };
  multiDisburseLoan?: boolean;
  maxTrancheCount?: Scalar;
  outstandingLoanBalance?: Scalar;
  charges?: LoanCharge[];
  accountingRule?: Lookup;
  accountingMappings?: {
    fundSourceAccount?: Lookup;
    loanPortfolioAccount?: Lookup;
    receivableInterestAccount?: Lookup;
    receivableFeeAccount?: Lookup;
    receivablePenaltyAccount?: Lookup;
    transfersInSuspenseAccount?: Lookup;
    interestOnLoanAccount?: Lookup;
    incomeFromFeeAccount?: Lookup;
    incomeFromPenaltyAccount?: Lookup;
    incomeFromRecoveryAccount?: Lookup;
    writeOffAccount?: Lookup;
    overpaymentLiabilityAccount?: Lookup;
  };
  paymentChannelToFundSourceMappings?: {
    paymentType?: Lookup;
    fundSourceAccount?: Lookup;
  }[];
  feeToIncomeAccountMappings?: {
    charge?: Lookup;
    incomeAccount?: Lookup;
  }[];
  penaltyToIncomeAccountMappings?: {
    charge?: Lookup;
    incomeAccount?: Lookup;
  }[];
  fundOptions?: Lookup[];
  currencyOptions?: Lookup[];
  valueConditionTypeOptions?: Lookup[];
  interestRateFrequencyTypeOptions?: Lookup[];
  repaymentFrequencyTypeOptions?: Lookup[];
  amortizationTypeOptions?: Lookup[];
  interestTypeOptions?: Lookup[];
  interestCalculationPeriodTypeOptions?: Lookup[];
  transactionProcessingStrategyOptions?: Lookup[];
  daysInYearTypeOptions?: Lookup[];
  daysInMonthTypeOptions?: Lookup[];
  preClosureInterestCalculationStrategyOptions?: Lookup[];
  rescheduleStrategyTypeOptions?: Lookup[];
  interestRecalculationCompoundingTypeOptions?: Lookup[];
  interestRecalculationFrequencyTypeOptions?: Lookup[];
  interestRecalculationNthDayTypeOptions?: Lookup[];
  interestRecalculationDayOfWeekTypeOptions?: Lookup[];
  chargeOptions?: LoanCharge[];
}

