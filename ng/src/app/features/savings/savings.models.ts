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
