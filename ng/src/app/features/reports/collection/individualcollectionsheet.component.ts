import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { LocaleService } from '../../../core/locale.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { LegacyDates, ReportsNavigation, legacyCompare, quiet } from '../reports-common';
import {
  CollectionApi,
  CollectionSheet,
  IdNameItem,
  LoanOfficer,
  SheetClient,
  SheetLoan,
  SheetSaving,
  depositTypeCode,
  loanTotalDue,
  numberOrZero,
} from './collection.api';

const PAYMENT_FIELDS = ['paymentTypeId', 'accountNumber', 'checkNumber', 'routingCode', 'receiptNumber', 'bankNumber'] as const;

/** Payment details typed on a loan/savings row (only when its "Add payment detail" row is open and a type chosen). */
function paymentDetails(row: SheetLoan | SheetSaving): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (row.showPaymentDetails && row.paymentTypeId != '') {
    for (const f of PAYMENT_FIELDS) out[f] = row[f];
  }
  return out;
}

/** Opens the payment details row of a loan or savings entry (all fields empty). */
function openPaymentDetails(row: SheetLoan | SheetSaving): void {
  row.showPaymentDetails = true;
  for (const f of PAYMENT_FIELDS) row[f] = '';
}

/**
 * `#/individualcollectionsheet` (S9-R014). Port of `views/collection/individualcollectionsheet.html` +
 * IndividualCollectionSheetController: office → loan officer → date, the clients' loan repayments and savings dues
 * (POST /collectionsheet?command=generateCollectionSheet) with optional payment details per row; save
 * (POST /collectionsheet?command=saveCollectionSheet, then the "saved" message for 3 s).
 */
@Component({
  selector: 'mifos-r-individualcollectionsheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './individualcollectionsheet.html',
})
export class IndividualcollectionsheetComponent implements OnInit {
  private readonly api = inject(CollectionApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dates = inject(LegacyDates);
  private readonly storage = inject(LocalStorageService);
  private readonly locale = inject(LocaleService);
  readonly cmp = legacyCompare;

  offices: IdNameItem[] = [];
  loanOfficers: LoanOfficer[] | undefined;
  officeId: number | null | undefined;
  loanOfficerId: number | null | undefined;
  date: { transactionDate?: Date | string | null } = { transactionDate: new Date() };
  formData: { dateFormat?: string; locale?: string; transactionDate?: string; staffId?: number | null; officeId?: number | null } = {};
  collectionsheetdata: CollectionSheet | undefined;
  clients: SheetClient[] | undefined;
  noData = false;
  val = false;
  savesuccess = false;

  ngOnInit(): void {
    quiet(this.api.offices(), (data) => (this.offices = data));
    if (this.storage.get('Success') === 'true') {
      this.savesuccess = true;
      this.storage.remove('Success');
      this.val = true;
      setTimeout(() => (this.val = false), 3000);
    }
  }

  officeSelected(officeId: number | null | undefined): void {
    this.officeId = officeId;
    if (officeId) {
      quiet(this.api.loanOfficers(officeId), (data) => (this.loanOfficers = data));
    }
  }

  showLoanPaymentDetails(clientIndex: number, index: number): void {
    openPaymentDetails(this.collectionsheetdata!.clients![clientIndex].loans![index]);
  }

  showSavingsPaymentDetails(clientIndex: number, index: number): void {
    openPaymentDetails(this.collectionsheetdata!.clients![clientIndex].savings![index]);
  }

  previewCollectionSheet(): void {
    this.formData = { dateFormat: this.locale.df, locale: this.storage.languageCode() };
    if (this.date.transactionDate) {
      this.formData.transactionDate = this.dates.format(this.date.transactionDate, this.locale.df);
    }
    this.formData.staffId = this.loanOfficerId;
    this.formData.officeId = this.officeId;
    quiet(this.api.collectionSheet('generateCollectionSheet', this.formData), (data) => {
      if ((data.clients ?? []).length > 0) {
        this.collectionsheetdata = data;
        this.clients = data.clients;
      } else {
        this.noData = true;
        setTimeout(() => (this.noData = false), 3000);
      }
    });
  }

  submit(): void {
    const data: Record<string, unknown> = { dateFormat: this.locale.df, locale: this.storage.languageCode() };
    if (this.date.transactionDate) {
      data['transactionDate'] = this.dates.format(this.date.transactionDate, this.locale.df);
    }
    data['actualDisbursementDate'] = this.formData.transactionDate;
    data['bulkDisbursementTransactions'] = [];
    const repayments: Record<string, unknown>[] = [];
    const savingsDue: Record<string, unknown>[] = [];
    for (const client of this.clients ?? []) {
      for (const saving of client.savings ?? []) {
        const t = {
          savingsId: saving.savingsId,
          transactionAmount: numberOrZero(saving.dueAmount),
          depositAccountType: depositTypeCode(saving.depositAccountType),
          ...paymentDetails(saving),
        };
        if ((t.transactionAmount as number) > 0) savingsDue.push(t);
      }
      for (const loan of client.loans ?? []) {
        repayments.push({ loanId: loan.loanId, transactionAmount: loanTotalDue(loan), ...paymentDetails(loan) });
      }
    }
    data['bulkRepaymentTransactions'] = repayments;
    data['bulkSavingsDueTransactions'] = savingsDue;
    quiet(this.api.collectionSheet('saveCollectionSheet', data), () => {
      this.storage.set('Success', true);
      this.nav.reload();
    });
  }
}
