import type { DynamicJson } from '../loans/loans.models';

/** Fineract accounting data used by the accounting screens (only the fields the screens read are declared). */
export type { DynamicJson };

/** `{id, name}` items: offices, payment types, products, provisioning categories, tags. */
export interface NamedItem {
  id: number;
  name?: string;
  glCode?: string;
  categoryName?: string;
  nameDecorated?: string;
  code?: string;
  value?: string;
}

export interface CurrencyOption {
  code: string;
  name?: string;
  displaySymbol?: string;
  displayLabel?: string;
}

export interface CurrencyConfig {
  selectedCurrencyOptions: CurrencyOption[];
}

export interface AccountingClosure {
  id?: number;
  officeId?: number;
  officeName?: string;
  closingDate?: number[];
  comments?: string;
  createdByUsername?: string;
}

/** A GL account (`GET glaccounts`). */
export interface GlAccount {
  id: number;
  name?: string;
  glCode?: string;
  parentId?: number | null;
  type?: { id?: number; value?: string; code?: string };
  usage?: { id?: number; value?: string; code?: string };
  tagId?: { id?: number; name?: string };
  disabled?: boolean;
  manualEntriesAllowed?: boolean;
  description?: string;
  nameDecorated?: string;
}

/** `GET glaccounts/template` / `GET glaccounts/:id?template=true`: the account plus the per-type options. */
export interface GlAccountTemplate extends Partial<GlAccount> {
  accountTypeOptions?: NamedItem[];
  usageOptions?: NamedItem[];
  parentName?: string;
  allowedAssetsTagOptions?: NamedItem[];
  allowedLiabilitiesTagOptions?: NamedItem[];
  allowedEquityTagOptions?: NamedItem[];
  allowedIncomeTagOptions?: NamedItem[];
  allowedExpensesTagOptions?: NamedItem[];
  assetHeaderAccountOptions?: NamedItem[];
  liabilityHeaderAccountOptions?: NamedItem[];
  equityHeaderAccountOptions?: NamedItem[];
  incomeHeaderAccountOptions?: NamedItem[];
  expenseHeaderAccountOptions?: NamedItem[];
}

/** A node of the chart-of-accounts tree. */
export interface CoaNode {
  id: number;
  name?: string;
  glCode?: string;
  parentId?: number | null;
  children: CoaNode[];
  collapsed?: string;
}

export interface AccountingRule {
  id?: number;
  name?: string;
  officeId?: number;
  officeName?: string;
  description?: string;
  allowMultipleCreditEntries?: boolean;
  allowMultipleDebitEntries?: boolean;
  creditAccounts?: NamedItem[];
  debitAccounts?: NamedItem[];
  creditTags?: { tag: NamedItem }[];
  debitTags?: { tag: NamedItem }[];
}

/** `GET accountingrules/template` / `GET accountingrules/:id?template=true`. */
export interface AccountingRuleTemplate extends AccountingRule {
  allowedAccounts?: NamedItem[];
  allowedOffices?: NamedItem[];
  allowedCreditTagOptions?: NamedItem[];
  allowedDebitTagOptions?: NamedItem[];
}

/** One journal entry line. */
export interface JournalEntry {
  id?: number;
  transactionId?: string;
  manualEntry?: boolean;
  reversed?: boolean;
  officeName?: string;
  transactionDate?: number[];
  createdByUserName?: string;
  createdDate?: number[];
  glAccountType?: { value?: string };
  glAccountName?: string;
  glAccountCode?: string;
  entryType?: { value?: string; code?: string };
  currency?: { displaySymbol?: string; name?: string };
  amount?: number;
  comments?: string;
  referenceNumber?: string;
  /** Payment details etc. (depends on the transaction's origin). */
  transactionDetails?: DynamicJson;
}

export interface JournalEntryPage {
  totalFilteredRecords?: number;
  pageItems: JournalEntry[];
}

export interface FinancialActivityMapping {
  id?: number;
  financialActivityData?: NamedItem;
  glAccountData?: NamedItem;
}

export interface FinancialActivityMappingTemplate extends FinancialActivityMapping {
  glAccountOptions?: GlAccountOptionsByType;
  financialActivityOptions?: NamedItem[];
}

export interface GlAccountOptionsByType {
  assetAccountOptions?: NamedItem[];
  liabilityAccountOptions?: NamedItem[];
  equityAccountOptions?: NamedItem[];
}

export interface ProvisioningEntry {
  id?: number;
  createdUser?: string;
  createdDate?: number[];
  reservedAmount?: number;
  journalEntry?: boolean;
}

export interface ProvisioningEntryPage {
  totalFilteredRecords?: number;
  pageItems: DynamicJson[];
}

/** An account row of the opening balances screen. */
export interface OpeningBalanceGl {
  glAccountId?: number;
  amount?: number;
  entryType?: { value?: string };
  debit?: number | string;
  credit?: number | string;
  glAccountType?: { value?: string };
  glAccountCode?: string;
  glAccountName?: string;
}

export interface OpeningBalances {
  assetAccountOpeningBalances?: OpeningBalanceGl[];
  liabityAccountOpeningBalances?: OpeningBalanceGl[];
  equityAccountOpeningBalances?: OpeningBalanceGl[];
  incomeAccountOpeningBalances?: OpeningBalanceGl[];
  expenseAccountOpeningBalances?: OpeningBalanceGl[];
  contraAccount?: { name?: string; glCode?: string; id?: number };
}
