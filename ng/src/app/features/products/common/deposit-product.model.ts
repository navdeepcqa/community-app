import {
  AccountName,
  AccountingMappingOptions,
  ChargeAccountMapping,
  ChargeSummary,
  CurrencyOption,
  EnumOption,
  FormValue,
  NamedOption,
  PaymentChannelMapping,
  SavingsAccountingMappings,
  SummaryMappingRow,
} from './product-http';
import { ChartBody, InterestChart } from '../interest-chart/deposit-chart';

/** `GET /fixeddepositproducts/template` / `/recurringdepositproducts/template` (also part of `?template=true`). */
export interface DepositProductTemplate {
  currencyOptions?: CurrencyOption[];
  interestCompoundingPeriodType?: EnumOption;
  interestPostingPeriodType?: EnumOption;
  interestCalculationType?: EnumOption;
  interestCalculationDaysInYearType?: EnumOption;
  interestCompoundingPeriodTypeOptions?: EnumOption[];
  interestPostingPeriodTypeOptions?: EnumOption[];
  interestCalculationTypeOptions?: EnumOption[];
  interestCalculationDaysInYearTypeOptions?: EnumOption[];
  lockinPeriodFrequencyTypeOptions?: EnumOption[];
  periodFrequencyTypeOptions?: EnumOption[];
  preClosurePenalInterestOnTypeOptions?: EnumOption[];
  taxGroupOptions?: NamedOption[];
  chargeOptions?: ChargeSummary[];
  penaltyOptions?: ChargeSummary[];
  paymentTypeOptions?: NamedOption[];
  accountingMappingOptions?: AccountingMappingOptions;
  chartTemplate?: InterestChart;
}

/** A fixed or recurring deposit product (`GET /…depositproducts/:id`, with `template=true` also the template). */
export interface DepositProduct extends DepositProductTemplate {
  id: number;
  name?: string;
  shortName?: string;
  description?: string;
  currency?: CurrencyOption;
  minDepositAmount?: number;
  depositAmount?: number;
  maxDepositAmount?: number;
  nominalAnnualInterestRate?: number;
  minRequiredOpeningBalance?: number;
  lockinPeriodFrequency?: number;
  lockinPeriodFrequencyType?: EnumOption;
  minDepositTerm?: number;
  minDepositTermType?: EnumOption;
  maxDepositTerm?: number;
  maxDepositTermType?: EnumOption;
  inMultiplesOfDepositTerm?: number;
  inMultiplesOfDepositTermType?: EnumOption;
  interestFreeFromPeriod?: number;
  interestFreeToPeriod?: number;
  interestFreePeriodFrequencyType?: EnumOption;
  preClosurePenalApplicable?: boolean;
  preClosurePenalInterest?: number;
  preClosurePenalInterestOnType?: EnumOption;
  withHoldTax?: boolean;
  taxGroup?: NamedOption;
  accountingRule?: EnumOption;
  activeChart?: InterestChart;
  charges?: ChargeSummary[];
  accountingMappings?: Record<
    | 'savingsReferenceAccount'
    | 'savingsControlAccount'
    | 'transfersInSuspenseAccount'
    | 'escheatLiabilityAccount'
    | 'incomeFromFeeAccount'
    | 'incomeFromPenaltyAccount'
    | 'interestOnSavingsAccount'
    | 'writeOffAccount'
    | 'overdraftPortfolioControl'
    | 'incomeFromInterest',
    AccountName | undefined
  >;
  paymentChannelToFundSourceMappings?: PaymentChannelMapping[];
  feeToIncomeAccountMappings?: ChargeAccountMapping[];
  penaltyToIncomeAccountMappings?: ChargeAccountMapping[];
  // recurring deposit
  isMandatoryDeposit?: boolean;
  allowWithdrawal?: boolean;
  adjustAdvanceTowardsFuturePayments?: boolean;
  minBalanceForInterestCalculation?: number;
  recurringDepositFrequency?: number;
  recurringDepositFrequencyType?: EnumOption;
}

/** Request body of the deposit product forms (fixed and recurring). */
export interface DepositProductForm {
  name?: FormValue;
  shortName?: FormValue;
  description?: FormValue;
  currencyCode?: FormValue;
  digitsAfterDecimal?: FormValue;
  inMultiplesOf?: FormValue;
  minDepositAmount?: FormValue;
  depositAmount?: FormValue;
  maxDepositAmount?: FormValue;
  nominalAnnualInterestRate?: FormValue;
  minRequiredOpeningBalance?: FormValue;
  lockinPeriodFrequency?: FormValue;
  lockinPeriodFrequencyType?: FormValue;
  interestCompoundingPeriodType?: FormValue;
  interestPostingPeriodType?: FormValue;
  interestCalculationType?: FormValue;
  interestCalculationDaysInYearType?: FormValue;
  accountingRule?: FormValue;
  preClosurePenalApplicable?: FormValue;
  preClosurePenalInterest?: FormValue;
  preClosurePenalInterestOnTypeId?: FormValue;
  minDepositTerm?: FormValue;
  maxDepositTerm?: FormValue;
  minDepositTermTypeId?: FormValue;
  maxDepositTermTypeId?: FormValue;
  inMultiplesOfDepositTerm?: FormValue;
  inMultiplesOfDepositTermTypeId?: FormValue;
  isMandatoryDeposit?: FormValue;
  allowWithdrawal?: FormValue;
  adjustAdvanceTowardsFuturePayments?: FormValue;
  minBalanceForInterestCalculation?: FormValue;
  withHoldTax?: FormValue;
  taxGroupId?: FormValue;
  savingsReferenceAccountId?: FormValue;
  savingsControlAccountId?: FormValue;
  transfersInSuspenseAccountId?: FormValue;
  escheatLiabilityId?: FormValue;
  incomeFromFeeAccountId?: FormValue;
  incomeFromPenaltyAccountId?: FormValue;
  interestOnSavingsAccountId?: FormValue;
  writeOffAccountId?: FormValue;
  overdraftPortfolioControlId?: FormValue;
  incomeFromInterestId?: FormValue;
  paymentChannelToFundSourceMappings?: { paymentTypeId?: FormValue; fundSourceAccountId?: FormValue }[];
  feeToIncomeAccountMappings?: { chargeId?: FormValue; incomeAccountId?: FormValue }[];
  penaltyToIncomeAccountMappings?: { chargeId?: FormValue; incomeAccountId?: FormValue }[];
  charges?: { id: number }[];
  locale?: string;
  charts?: ChartBody[];
}

/** The create wizards' summary step: form values plus the labels of the chosen options. */
export interface DepositProductPreview extends DepositProductForm {
  currency?: { name?: string };
  interestCompoundingPeriodOption?: { value?: string };
  interestPostingPeriodOption?: { value?: string };
  interestCalculationOption?: { value?: string };
  interestCalculationDaysInYearOption?: { value?: string };
  lockinPeriodFrequencyOption?: { value?: string };
  preClosurePenalInterestOnType?: { value?: string };
  taxGroup?: { name?: string };
  accountingMappings?: SavingsAccountingMappings;
  paymentChannelToFundSourceMappings?: SummaryMappingRow[];
  feeToIncomeAccountMappings?: SummaryMappingRow[];
  penaltyToIncomeAccountMappings?: SummaryMappingRow[];
  // Shown by the summary step but never filled by the wizard (labels of the deposit term types, the chart).
  id?: number;
  minDepositTermType?: { value?: string };
  maxDepositTermType?: { value?: string };
  inMultiplesOfDepositTermType?: { value?: string };
  activeChart?: InterestChart;
}
