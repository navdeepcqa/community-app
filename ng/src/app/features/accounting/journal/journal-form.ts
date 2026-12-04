import { Directive, inject } from '@angular/core';
import { AccountingApi } from '../accounting.api';
import { optionEq } from '../accounting-imports';
import { CurrencyOption, NamedItem } from '../accounting.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** A credit or debit row of a journal entry form. */
export interface EntryRow {
  select?: NamedItem;
  crAmount?: number | string;
  debitAmount?: number | string;
}

/** The journal entry form (manual entry and frequent posting). */
export interface JournalForm {
  officeId?: number;
  currencyCode?: string;
  referenceNumber?: string;
  comments?: string;
  paymentTypeId?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
  rule?: JournalRule;
  crAccounts: EntryRow[];
  dbAccounts: EntryRow[];
  crAmountTemplate?: unknown;
  debitAmountTemplate?: unknown;
}

/** An accounting rule as frequent posting uses it (with its accounts). */
export interface JournalRule extends NamedItem {
  allowMultipleCreditEntries?: boolean;
  allowMultipleDebitEntries?: boolean;
  creditAccounts?: NamedItem[];
  debitAccounts?: NamedItem[];
}

/** `POST journalentries` body, keys in the legacy order. */
export interface JournalEntryBody {
  locale: string;
  dateFormat: string;
  officeId?: number;
  transactionDate?: string | Date;
  referenceNumber?: string;
  comments?: string;
  accountingRule?: number;
  currencyCode?: string;
  paymentTypeId?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
  credits: { glAccountId?: number; amount?: number | string }[];
  debits: { glAccountId?: number; amount?: number | string }[];
}

/** What the manual journal entry and frequent posting screens share. */
@Directive()
export abstract class JournalFormScreen {
  protected readonly api = inject(AccountingApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);
  readonly cmp = optionEq;
  attempted: Record<string, boolean> = {};

  first: { date?: Date } = {};
  errorcreditevent = false;
  errordebitevent = false;
  restrictDate = new Date();
  showPaymentDetails = false;
  paymentTypes: NamedItem[] | undefined;
  currencyOptions: CurrencyOption[] | undefined;
  offices: NamedItem[] | undefined;
  abstract formData: JournalForm;

  /** Payment types, currencies (first one selected) and offices (first one selected), in the legacy order. */
  protected loadOptions(): void {
    this.api.paymentTypes().subscribe((data) => (this.paymentTypes = data));
    this.api.currencies({ fields: 'selectedCurrencyOptions' }).subscribe((data) => {
      this.currencyOptions = data.selectedCurrencyOptions;
      this.formData.currencyCode = this.currencyOptions[0].code;
    });
    this.api.offices().subscribe((data) => {
      this.offices = data;
      this.formData.officeId = this.offices[0].id;
    });
  }

  /** The header of the request body (everything before the credits/debits). */
  protected entryHeader(withRule: boolean): JournalEntryBody {
    const f = this.formData;
    // key order of the legacy body: locale, dateFormat, officeId, transactionDate, referenceNumber, comments, …
    // (credits and debits are added last by the caller)
    const ordered = {
      locale: this.fmt.localeCode,
      dateFormat: this.fmt.dateFormat,
      officeId: f.officeId,
      transactionDate: this.fmt.dateOrValue(this.first.date, this.fmt.dateFormat),
      referenceNumber: f.referenceNumber,
      comments: f.comments,
    } as JournalEntryBody;
    if (withRule && f.rule) {
      ordered.accountingRule = f.rule.id;
    }
    Object.assign(ordered, {
      currencyCode: f.currencyCode,
      paymentTypeId: f.paymentTypeId,
      accountNumber: f.accountNumber,
      checkNumber: f.checkNumber,
      routingCode: f.routingCode,
      receiptNumber: f.receiptNumber,
      bankNumber: f.bankNumber,
    });
    return ordered;
  }

  protected post(body: JournalEntryBody): void {
    this.api.createJournalEntry({}, body).subscribe((data) => this.nav.navigate('/viewtransactions/' + data.transactionId));
  }
}
