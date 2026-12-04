import type { ApplicationCharge, ChargeRequest, DatatableEntry, EntityDatatable, InterestRateChart } from './account-application';
import { EnumOption } from './savings-shared';

/**
 * Fineract payloads read by the savings screens (only the fields the screens use). Dates are Fineract `[y, m, d]`
 * arrays; amounts are numbers.
 */

export type FineractDate = number[] | string;

export interface Currency {
  code?: string;
  name?: string;
  decimalPlaces?: number;
  inMultiplesOf?: number;
  displaySymbol?: string;
  displayLabel?: string;
}

export interface StaffOption {
  id: number;
  displayName?: string;
}

export interface PaymentType {
  id: number;
  name?: string;
}

export interface PaymentDetail {
  paymentType?: PaymentType;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
}

/** A charge definition (`/charges/:id?template=true`) or an account charge. */
export interface SavingsCharge {
  id?: number;
  chargeId?: number;
  name?: string;
  penalty?: boolean;
  currency?: Currency;
  chargeTimeType?: EnumOption;
  chargeCalculationType?: EnumOption;
  chargePaymentMode?: EnumOption;
  dueDate?: FineractDate;
  feeOnMonthDay?: number[];
  feeInterval?: number;
  amount?: number;
  amountPaid?: number;
  amountWaived?: number;
  amountOutstanding?: number;
  amountOrPercentage?: number;
  percentage?: number;
  isActive?: boolean;
}

export interface SavingsTransaction {
  id: number;
  accountId?: number;
  accountNo?: string;
  transactionType?: EnumOption & { deposit?: boolean; withdrawal?: boolean };
  date?: FineractDate;
  submittedOnDate?: FineractDate;
  currency?: Currency;
  amount?: number;
  runningBalance?: number;
  reversed?: boolean | string;
  interestedPostedAsOn?: boolean;
  lienTransaction?: boolean;
  note?: string;
  paymentDetailData?: PaymentDetail;
  paymentTypeOptions?: PaymentType[];
  transfer?: { id?: number; reversed?: boolean };
  submittedByUsername?: string;
}

/** `/savingsaccounts/:id/transactions/template` (and the deposit equivalents). */
export interface TransactionTemplate {
  accountId?: number;
  accountNo?: string;
  amount?: number;
  date?: FineractDate;
  currency?: Currency;
  paymentTypeOptions?: PaymentType[];
}

/** One row of a paged list (`/savingsaccounts/:id/onholdtransactions`). */
export interface OnHoldTransaction {
  id: number;
  savingsId?: number;
  savingsAccountNo?: string;
  savingsClientName?: string;
  loanId?: number;
  loanAccountNo?: string;
  loanClientName?: string;
  transactionType?: EnumOption;
  transactionDate?: FineractDate;
  amount?: number;
  reversed?: boolean;
}

export interface CodeValue {
  id: number;
  name?: string;
  position?: number;
  description?: string;
  isActive?: boolean;
}

/** Account `timeline` (savings, deposits, shares). */
export interface Timeline {
  submittedOnDate?: FineractDate;
  submittedByUsername?: string;
  submittedByFirstname?: string;
  submittedByLastname?: string;
  approvedOnDate?: FineractDate;
  approvedDate?: FineractDate;
  approvedByUsername?: string;
  approvedByFirstname?: string;
  approvedByLastname?: string;
  activatedOnDate?: FineractDate;
  activatedDate?: FineractDate;
  activatedByUsername?: string;
  activatedByFirstname?: string;
  activatedByLastname?: string;
  rejectedOnDate?: FineractDate;
  withdrawnOnDate?: FineractDate;
  closedOnDate?: FineractDate;
  closedByUsername?: string;
}

export interface OfficeOption {
  id: number;
  name?: string;
}

export interface ClientOption {
  id: number;
  displayName?: string;
  officeId?: number;
  officeName?: string;
}

export interface AccountOption {
  id: number;
  accountNo?: string;
  productName?: string;
  savingsProductName?: string;
  productId?: number;
  clientId?: number;
  clientName?: string;
}

// ----- account transfers / standing instructions ------------------------------------------------------------------------

/** `/accounttransfers/template` */
export interface TransferTemplate {
  currency?: Currency;
  fromAccount?: AccountOption;
  fromAccountType?: EnumOption;
  fromClient?: ClientOption;
  fromOffice?: OfficeOption;
  transferAmount?: number;
  toOfficeOptions?: OfficeOption[];
  toAccountTypeOptions?: EnumOption[];
  toClientOptions?: ClientOption[];
  toAccountOptions?: AccountOption[];
}

/** `/accounttransfers/:id` */
export interface AccountTransfer {
  id?: number;
  fromAccount?: AccountOption;
  fromAccountType?: EnumOption;
  fromClient?: ClientOption;
  fromOffice?: OfficeOption;
  toAccount?: AccountOption;
  toAccountType?: EnumOption;
  toClient?: ClientOption;
  toOffice?: OfficeOption;
  currency?: Currency;
  transferAmount?: number;
  transferDate?: FineractDate;
  transferDescription?: string;
  reversed?: boolean;
}

/** `/standinginstructions/:id` (with `associations=template` for editing) and `/standinginstructions/template`. */
export interface StandingInstruction {
  id?: number;
  name?: string;
  amount?: number;
  fromOffice?: OfficeOption;
  fromClient?: ClientOption;
  fromAccountType?: EnumOption;
  fromAccount?: AccountOption;
  toOffice?: OfficeOption;
  toClient?: ClientOption;
  toAccountType?: EnumOption;
  toAccount?: AccountOption;
  transferType?: EnumOption;
  priority?: EnumOption;
  status?: EnumOption;
  instructionType?: EnumOption;
  recurrenceType?: EnumOption;
  recurrenceFrequency?: EnumOption;
  recurrenceInterval?: number;
  recurrenceOnMonthDay?: number[];
  validFrom?: FineractDate;
  validTill?: FineractDate;
  transferAmount?: number;
  fromAccountOptions?: AccountOption[];
  fromAccountTypeOptions?: EnumOption[];
  toOfficeOptions?: OfficeOption[];
  toClientOptions?: ClientOption[];
  toAccountTypeOptions?: EnumOption[];
  toAccountOptions?: AccountOption[];
  transferTypeOptions?: EnumOption[];
  priorityOptions?: EnumOption[];
  statusOptions?: EnumOption[];
  instructionTypeOptions?: EnumOption[];
  recurrenceTypeOptions?: EnumOption[];
  recurrenceFrequencyOptions?: EnumOption[];
}

/** A transfer made by a standing instruction (`associations=transactions`). */
export interface StandingInstructionTransfer {
  id?: number;
  reversed?: boolean;
  transferAmount?: number;
  transferDate?: FineractDate;
  transferDescription?: string;
}

/** `/standinginstructionrunhistory` row. */
export interface StandingInstructionRun {
  standingInstructionId?: number;
  name?: string;
  fromOffice?: OfficeOption;
  fromClient?: ClientOption;
  fromAccountType?: EnumOption;
  fromAccount?: AccountOption;
  toOffice?: OfficeOption;
  toClient?: ClientOption;
  toAccountType?: EnumOption;
  toAccount?: AccountOption;
  amount?: number;
  status?: string;
  executionTime?: FineractDate;
  errorLog?: string;
}

// ----- shares -----------------------------------------------------------------------------------------------------------

export interface ProductOption {
  id: number;
  name?: string;
  shortName?: string;
  depositAccountType?: EnumOption;
}

export interface PurchasedShares {
  id: number;
  accountId?: number;
  purchasedDate?: FineractDate;
  numberOfShares?: number;
  purchasedPrice?: number;
  status?: EnumOption;
  type?: EnumOption;
  amount?: number;
  chargeAmount?: number;
  amountPaid?: number;
  /** Ticked in the approve/reject additional shares list. */
  isApproved?: boolean;
}

/** `/accounts/share/template` and `/accounts/share/:id` (`template=true` for editing). */
export interface ShareAccount {
  id?: number;
  accountNo?: string;
  clientId?: number;
  clientName?: string;
  productId?: number;
  productName?: string;
  savingsAccountId?: number;
  savingsAccountNumber?: string;
  externalId?: string;
  status?: EnumOption & { submittedAndPendingApproval?: boolean; approved?: boolean; active?: boolean; closed?: boolean; rejected?: boolean };
  timeline?: Timeline;
  currency?: Currency;
  currentMarketPrice?: number;
  defaultShares?: number;
  minimumActivePeriod?: number;
  minimumActivePeriodTypeEnum?: EnumOption;
  lockinPeriod?: number;
  lockPeriodTypeEnum?: EnumOption;
  allowDividendCalculationForInactiveClients?: boolean;
  summary?: { totalApprovedShares?: number; totalPendingForApprovalShares?: number };
  purchasedShares?: PurchasedShares[];
  charges?: SavingsCharge[];
  dividends?: { id?: number; amount?: number; postedDate?: FineractDate; savingsTransactionId?: number; status?: EnumOption; accountId?: number }[];
  productOptions?: ProductOption[];
  chargeOptions?: SavingsCharge[];
  clientSavingsAccounts?: AccountOption[];
  /** Misspelt by the legacy create form's review step (so the savings account number stays empty there). */
  clientSavingsAccount?: never;
  lockinPeriodFrequencyTypeOptions?: EnumOption[];
  minimumActivePeriodFrequencyTypeOptions?: EnumOption[];
}

/** Share account create/edit form (request body of `POST/PUT /accounts/share`). */
export interface ShareAccountForm {
  productId?: number;
  submittedDate?: Date | string;
  externalId?: string;
  savingsAccountId?: number;
  requestedShares?: number | string;
  unitPrice?: number | string;
  applicationDate?: Date | string;
  minimumActivePeriod?: number | string;
  /** Misspelt in the legacy review step, so the review always shows it empty. */
  minimumAcctivePeriod?: never;
  minimumActivePeriodFrequencyType?: number;
  lockinPeriodFrequency?: number | string;
  lockinPeriodFrequencyType?: number;
  allowDividendCalculationForInactiveClients?: boolean;
  locale?: string;
  dateFormat?: string;
  clientId?: number | string;
  charges?: { id?: number; chargeId?: number; amount?: number }[];
}

/** First element of `array` whose `findattr` equals `model`, then its `retAttr` (legacy `formValue`). */
export function formValue<T extends object>(array: T[] | undefined, model?: unknown, findattr = 'id', retAttr = 'value'): unknown {
  const found = (array ?? []).find((obj) => (obj as Record<string, unknown>)[findattr] === model);
  return found ? (found as Record<string, unknown>)[retAttr] : undefined;
}

// ----- account applications (savings, fixed/recurring deposit, GSIM) ---------------------------------------------------------

/**
 * Request body of the savings / deposit / GSIM application forms. The form starts empty and is filled by the product
 * template, the user and submit (in that order, which is also the key order of the request).
 */
export interface AccountApplicationForm {
  productId?: number;
  clientId?: number | string;
  groupId?: number | string;
  centerId?: number | string;
  fieldOfficerId?: number;
  submittedOnDate?: Date | string;
  externalId?: string;
  nominalAnnualInterestRate?: number | string;
  minRequiredOpeningBalance?: number | string;
  lockinPeriodFrequency?: number | string;
  lockinPeriodFrequencyType?: number;
  withdrawalFeeAmount?: number | string;
  withdrawalFeeForTransfers?: boolean;
  withdrawalFeeType?: number;
  annualFeeAmount?: number | string;
  allowOverdraft?: boolean;
  overdraftLimit?: number | string;
  nominalAnnualInterestRateOverdraft?: number | string;
  minOverdraftForInterestCalculation?: number | string;
  lienAllowed?: boolean;
  maxAllowedLienLimit?: number | string;
  enforceMinRequiredBalance?: boolean;
  minRequiredBalance?: number | string;
  withHoldTax?: boolean;
  interestCompoundingPeriodType?: number;
  interestPostingPeriodType?: number;
  interestCalculationType?: number;
  interestCalculationDaysInYearType?: number;
  // deposits
  depositAmount?: number | string;
  depositPeriod?: number | string;
  depositPeriodFrequencyId?: number | string;
  linkAccountId?: number;
  transferInterestToSavings?: boolean | string;
  maturityInstructionId?: number;
  transferToSavingsId?: number | null;
  interestFreePeriodApplicable?: boolean;
  interestFreeFromPeriod?: number | string;
  interestFreeToPeriod?: number | string;
  interestFreePeriodFrequencyTypeId?: number | string;
  preClosurePenalApplicable?: boolean;
  preClosurePenalInterest?: number | string;
  preClosurePenalInterestOnTypeId?: number | string;
  minDepositTerm?: number | string;
  maxDepositTerm?: number | string;
  minDepositTermTypeId?: number | string;
  maxDepositTermTypeId?: number | string;
  inMultiplesOfDepositTerm?: number | string;
  inMultiplesOfDepositTermTypeId?: number | string;
  // recurring deposits
  mandatoryRecommendedDepositAmount?: number | string;
  isMandatoryDeposit?: boolean;
  allowWithdrawal?: boolean;
  adjustAdvanceTowardsFuturePayments?: boolean;
  isCalendarInherited?: boolean;
  recurringFrequency?: number | string;
  recurringFrequencyType?: number;
  recurringDepositFrequency?: number;
  expectedFirstDepositOnDate?: Date | string;
  // GSIM
  clientArray?: unknown[];
  savingsArray?: unknown[];
  childAccounts?: unknown[];
  // submit
  locale?: string;
  dateFormat?: string;
  monthDayFormat?: string;
  charges?: ChargeRequest[];
  charts?: Record<string, unknown>[];
  datatables?: DatatableEntry[];
}

/** Product template of an application (`/savingsaccounts/template`, `/fixeddepositaccounts/template`, ...) or an account read with `template=true`. */
export interface ApplicationTemplate {
  id?: number;
  accountNo?: string;
  clientId?: number;
  clientName?: string;
  groupId?: number;
  groupName?: string;
  savingsProductId?: number;
  depositProductId?: number;
  fieldOfficerId?: number;
  externalId?: string;
  currency?: Currency;
  timeline?: Timeline;
  taxGroup?: { id?: number; name?: string };
  status?: EnumOption;
  nominalAnnualInterestRate?: number;
  minRequiredOpeningBalance?: number;
  lockinPeriodFrequency?: number;
  lockinPeriodFrequencyType?: EnumOption;
  withdrawalFeeAmount?: number;
  withdrawalFeeForTransfers?: boolean;
  withdrawalFeeType?: EnumOption;
  annualFeeAmount?: number;
  allowOverdraft?: boolean;
  overdraftLimit?: number;
  nominalAnnualInterestRateOverdraft?: number;
  minOverdraftForInterestCalculation?: number;
  lienAllowed?: boolean;
  maxAllowedLienLimit?: number;
  enforceMinRequiredBalance?: boolean;
  minRequiredBalance?: number;
  minBalanceForInterestCalculation?: number;
  withHoldTax?: boolean;
  interestCompoundingPeriodType?: EnumOption;
  interestPostingPeriodType?: EnumOption;
  interestCalculationType?: EnumOption;
  interestCalculationDaysInYearType?: EnumOption;
  depositAmount?: number;
  depositPeriod?: number;
  depositPeriodFrequency?: EnumOption;
  linkedAccount?: AccountOption;
  transferInterestToSavings?: boolean;
  maturityInstructionOptions?: EnumOption[];
  interestFreePeriodApplicable?: boolean;
  interestFreeFromPeriod?: number;
  interestFreeToPeriod?: number;
  interestFreePeriodFrequencyType?: EnumOption | null;
  preClosurePenalApplicable?: boolean;
  preClosurePenalInterest?: number;
  preClosurePenalInterestOnType?: EnumOption | null;
  minDepositTerm?: number;
  maxDepositTerm?: number;
  minDepositTermType?: EnumOption | null;
  maxDepositTermType?: EnumOption | null;
  inMultiplesOfDepositTerm?: number;
  inMultiplesOfDepositTermType?: EnumOption | null;
  mandatoryRecommendedDepositAmount?: number;
  isMandatoryDeposit?: boolean;
  allowWithdrawal?: boolean;
  adjustAdvanceTowardsFuturePayments?: boolean;
  isCalendarInherited?: boolean;
  recurringFrequency?: number;
  recurringFrequencyType?: EnumOption;
  recurringDepositFrequency?: number;
  expectedFirstDepositOnDate?: FineractDate;
  accountChart?: InterestRateChart;
  charges?: ApplicationCharge[];
  datatables?: EntityDatatable[];
  productOptions?: ProductOption[];
  chargeOptions?: SavingsCharge[];
  fieldOfficerOptions?: StaffOption[];
  savingsAccounts?: AccountOption[];
  lockinPeriodFrequencyTypeOptions?: EnumOption[];
  withdrawalFeeTypeOptions?: EnumOption[];
  interestCompoundingPeriodTypeOptions?: EnumOption[];
  interestPostingPeriodTypeOptions?: EnumOption[];
  interestCalculationTypeOptions?: EnumOption[];
  interestCalculationDaysInYearTypeOptions?: EnumOption[];
  depositPeriodFrequencyIdOptions?: EnumOption[];
  depositPeriodTypeOptions?: EnumOption[];
  periodFrequencyTypeOptions?: EnumOption[];
  preClosurePenalInterestOnTypeOptions?: EnumOption[];
}

// ----- GSIM ---------------------------------------------------------------------------------------------------------------

/** `/groups/:groupId/gsimaccounts` entry. */
export interface GsimAccount {
  gsimId?: number;
  groupId?: number;
  accountNumber?: string;
  parentBalance?: number;
  savingsStatus?: string;
  childGSIMAccounts?: (AccountOption & { displayName?: string; status?: EnumOption; depositType?: EnumOption; accountBalance?: number; clientName?: string; clientId?: number })[];
}
