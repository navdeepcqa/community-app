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

/** First element of `array` whose `findattr` equals `model`, then its `retAttr` (`scope.formValue`). */
export function formValue<T extends object>(array: T[] | undefined, model?: unknown, findattr = 'id', retAttr = 'value'): unknown {
  const found = (array ?? []).find((obj) => (obj as Record<string, unknown>)[findattr] === model);
  return found ? (found as Record<string, unknown>)[retAttr] : undefined;
}
