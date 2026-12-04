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
  SheetGroup,
  defaultAttendance,
  depositTypeCode,
  loanTotalDue,
  numberOrZero,
} from './collection.api';

/** A due total per group+product, per product, or per currency. */
export interface DueTotal {
  groupId?: number;
  productId?: number;
  dueAmount: number | string;
  currencyCode?: string;
  currencySymbol?: string;
}

export interface PaymentDetail {
  paymentTypeId?: number | string;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
}

/** The save request (`formData` of CollectionSheetController). */
export interface CollectionSheetForm extends PaymentDetail {
  dateFormat?: string;
  locale?: string;
  calendarId?: number | string;
  transactionDate?: string;
  actualDisbursementDate?: string;
  clientsAttendance?: { clientId: number; attendanceType: number | null }[];
  bulkDisbursementTransactions?: unknown[];
  bulkRepaymentTransactions?: { loanId: number; transactionAmount: number }[];
  bulkSavingsDueTransactions?: { savingsId: number; transactionAmount: number | string; depositAccountType: number }[];
}

function addUp(existing: DueTotal, amount: number | string): void {
  existing.dueAmount = Math.ceil((Number(existing.dueAmount) + Number(amount)) * 100) / 100;
}

/**
 * `#/entercollectionsheet` (S9-R013). Port of `views/collection/collectionsheet.html` + CollectionSheetController:
 * office → loan officer → center/group, the generated sheet (POST …?command=generateCollectionSheet) with due totals
 * per group, product and currency, optional payment details, save (POST …?command=saveCollectionSheet, then the
 * "saved" message for 3 s); "Productive collection sheet" opens `#/productivesheet/…`.
 */
@Component({
  selector: 'mifos-r-collectionsheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './collectionsheet.html',
})
export class CollectionsheetComponent implements OnInit {
  private readonly api = inject(CollectionApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dates = inject(LegacyDates);
  private readonly storage = inject(LocalStorageService);
  private readonly locale = inject(LocaleService);
  readonly cmp = legacyCompare;

  offices: IdNameItem[] = [];
  centers: IdNameItem[] | '' = [];
  groups: IdNameItem[] | '' = [];
  loanOfficers: LoanOfficer[] | undefined;
  clientsAttendance: { clientId: number; attendanceType: number | null }[] = [];
  calendarId: number | string = '';
  formData: CollectionSheetForm = {};
  officeId: number | null | undefined;
  loanOfficerId: number | null | undefined;
  centerId: number | string | null = '';
  groupId: number | string | null = '';
  date: { transactionDate?: Date | string | null } = { transactionDate: new Date() };
  collectionsheetdata: CollectionSheet | '' | undefined;
  savingsgroups: SheetGroup[] | undefined;
  savingsGroupsTotal: DueTotal[] = [];
  loanGroupsTotal: DueTotal[] = [];
  savingsTotal: DueTotal[] = [];
  loansTotal: DueTotal[] = [];
  totalDueCollection: DueTotal[] = [];
  /** Created by the first payment-detail input (`ng-model` on `paymentDetail.x`). */
  paymentDetail: PaymentDetail | undefined;
  showPaymentDetails = false;
  noData = false;
  val = false;
  savesuccess = false;
  private centerOrGroupResource = '';

  ngOnInit(): void {
    quiet(this.api.offices(), (data) => (this.offices = data));
    if (this.storage.get('Success') === 'true') {
      this.savesuccess = true;
      this.storage.remove('Success');
      this.val = true;
      setTimeout(() => (this.val = false), 3000);
    }
  }

  /** The sheet (or undefined while none is shown), for the template. */
  sheet(): CollectionSheet | undefined {
    return this.collectionsheetdata || undefined;
  }

  productiveCollectionSheet(): void {
    // Without office and loan officer the form's required messages show (the button submits the form).
    if (this.officeId && this.loanOfficerId) {
      const officeName = this.offices.find((o) => o.id === this.officeId)?.name;
      const meetingDate = this.dates.format(this.date.transactionDate, this.locale.df);
      this.nav.go('/productivesheet/' + this.officeId + '/' + officeName + '/' + meetingDate + '/' + this.loanOfficerId);
    }
  }

  officeSelected(officeId: number | null | undefined): void {
    this.officeId = officeId;
    if (officeId) {
      quiet(this.api.loanOfficers(officeId), (data) => (this.loanOfficers = data));
      quiet(this.api.centers({ officeId, orderBy: 'name', sortOrder: 'ASC', limit: -1 }), (data) => (this.centers = data));
      quiet(this.api.groups({ officeId, orderBy: 'name', sortOrder: 'ASC', limit: -1 }), (data) => (this.groups = data));
    }
  }

  loanOfficerSelected(loanOfficerId: number | null | undefined): void {
    if (loanOfficerId) {
      this.loanOfficerId = loanOfficerId;
      const params = { officeId: this.officeId, staffId: loanOfficerId, orderBy: 'name', sortOrder: 'ASC', limit: -1 };
      quiet(this.api.centers(params), (data) => (this.centers = data));
      quiet(this.api.groups(params), (data) => (this.groups = data));
    } else {
      this.centers = '';
      this.groups = '';
    }
  }

  private meetingDate(recent: number[] | undefined): void {
    if (recent && !this.date.transactionDate) {
      this.date.transactionDate = new Date(this.dates.format(recent, this.locale.df));
    }
  }

  centerSelected(centerId: number | string | null): void {
    if (centerId) {
      this.collectionsheetdata = '';
      quiet(this.api.center(centerId as number, 'groupMembers,collectionMeetingCalendar'), (data) => {
        if ((data.groupMembers ?? []).length > 0) {
          this.groups = data.groupMembers ?? [];
        }
        this.meetingDate(data.collectionMeetingCalendar?.recentEligibleMeetingDate);
        if (data.collectionMeetingCalendar) {
          this.calendarId = data.collectionMeetingCalendar.id;
        }
        this.centerOrGroupResource = 'centerResource';
      });
    }
  }

  groupSelected(groupId: number | string | null): void {
    if (groupId) {
      this.collectionsheetdata = '';
      quiet(this.api.group(groupId as number, 'collectionMeetingCalendar'), (data) => {
        if (data.collectionMeetingCalendar) {
          this.calendarId = data.collectionMeetingCalendar.id;
        }
        this.meetingDate(data.collectionMeetingCalendar?.recentEligibleMeetingDate);
        this.centerOrGroupResource = 'groupResource';
      });
    } else if (this.centerId) {
      this.centerOrGroupResource = 'centerResource';
    }
  }

  setPayment(key: keyof PaymentDetail, value: string): void {
    (this.paymentDetail ??= {})[key] = value as never;
  }

  showPaymentDetailsFn(): void {
    this.showPaymentDetails = true;
  }

  previewCollectionSheet(): void {
    this.formData = { dateFormat: this.locale.df, locale: this.storage.languageCode(), calendarId: this.calendarId };
    this.showPaymentDetails = false;
    if (this.date.transactionDate) {
      this.formData.transactionDate = this.dates.format(this.date.transactionDate, this.locale.df);
    }
    const generated = (data: CollectionSheet) => {
      if ((data.groups ?? []).length > 0) {
        this.collectionsheetdata = data;
        for (const g of data.groups ?? []) defaultAttendance(g.clients, true);
        this.savingsgroups = data.groups;
        this.sumTotalDueCollection();
      } else {
        this.noData = true;
        setTimeout(() => (this.noData = false), 3000);
      }
    };
    if (this.centerOrGroupResource === 'centerResource' && this.calendarId !== '') {
      quiet(this.api.entityCommand('centers', this.centerId ?? '', 'generateCollectionSheet', this.formData), generated);
    } else if (this.centerOrGroupResource === 'groupResource' && this.calendarId !== '') {
      quiet(this.api.entityCommand('groups', this.groupId ?? '', 'generateCollectionSheet', this.formData), generated);
    } else {
      quiet(this.api.entityCommand('groups', 0, 'generateCollectionSheet', this.formData), (data) => (this.collectionsheetdata = data));
    }
  }

  /** Due totals: per group and product, per product, then per currency (loans first, then savings). */
  sumTotalDueCollection(): void {
    this.totalDueCollection = [];
    this.sumGroupDueCollection();
    this.savingsTotal = this.sumByProduct(this.savingsGroupsTotal);
    this.loansTotal = this.sumByProduct(this.loanGroupsTotal);
    this.sumByCurrency(this.loansTotal);
    this.sumByCurrency(this.savingsTotal);
  }

  private sumGroupDueCollection(): void {
    this.savingsGroupsTotal = [];
    this.loanGroupsTotal = [];
    for (const group of this.savingsgroups ?? []) {
      for (const client of group.clients ?? []) {
        for (const saving of client.savings ?? []) {
          const due = numberOrZero(saving.dueAmount);
          const existing = this.savingsGroupsTotal.find((t) => t.groupId === group.groupId && t.productId === saving.productId);
          if (!existing) {
            this.savingsGroupsTotal.push({
              groupId: group.groupId, productId: saving.productId, dueAmount: due,
              currencyCode: saving.currency?.code, currencySymbol: saving.currency?.displaySymbol,
            });
          } else {
            addUp(existing, due);
          }
        }
        for (const loan of client.loans ?? []) {
          const due = loanTotalDue(loan);
          const existing = this.loanGroupsTotal.find((t) => t.groupId === group.groupId && t.productId === loan.productId);
          if (!existing) {
            this.loanGroupsTotal.push({
              groupId: group.groupId, productId: loan.productId, dueAmount: due,
              currencyCode: loan.currency?.code, currencySymbol: loan.currency?.displaySymbol,
            });
          } else {
            addUp(existing, due);
          }
        }
      }
    }
  }

  private sumByProduct(groupTotals: DueTotal[]): DueTotal[] {
    const out: DueTotal[] = [];
    for (const g of groupTotals) {
      const due = numberOrZero(g.dueAmount);
      const existing = out.find((t) => t.productId === g.productId);
      if (!existing) {
        out.push({ productId: g.productId, currencyCode: g.currencyCode, currencySymbol: g.currencySymbol, dueAmount: due });
      } else {
        addUp(existing, due);
      }
    }
    return out;
  }

  private sumByCurrency(totals: DueTotal[]): void {
    for (const t of totals) {
      const due = numberOrZero(t.dueAmount);
      const existing = this.totalDueCollection.find((c) => c.currencyCode === t.currencyCode);
      if (!existing) {
        this.totalDueCollection.push({ currencyCode: t.currencyCode, currencySymbol: t.currencySymbol, dueAmount: due });
      } else {
        addUp(existing, due);
      }
    }
  }

  submit(): void {
    this.formData.calendarId = this.calendarId;
    this.formData.dateFormat = this.locale.df;
    this.formData.locale = this.storage.languageCode();
    if (this.date.transactionDate) {
      this.formData.transactionDate = this.dates.format(this.date.transactionDate, this.locale.df);
    }
    this.formData.actualDisbursementDate = this.formData.transactionDate;
    for (const group of this.savingsgroups ?? []) {
      for (const client of group.clients ?? []) {
        this.clientsAttendance.push({ clientId: client.clientId, attendanceType: client.attendanceType != undefined ? client.attendanceType.id : null });
      }
    }
    this.formData.clientsAttendance = this.clientsAttendance;
    if (this.showPaymentDetails && !this.paymentDetail) {
      // The controller read `paymentDetail.paymentTypeId` here and failed when no payment field was filled: no request.
      return;
    }
    if (this.showPaymentDetails && this.paymentDetail && this.paymentDetail.paymentTypeId != '') {
      Object.assign(this.formData, {
        paymentTypeId: this.paymentDetail.paymentTypeId,
        accountNumber: this.paymentDetail.accountNumber,
        checkNumber: this.paymentDetail.checkNumber,
        routingCode: this.paymentDetail.routingCode,
        receiptNumber: this.paymentDetail.receiptNumber,
        bankNumber: this.paymentDetail.bankNumber,
      });
    }
    this.formData.bulkDisbursementTransactions = [];
    const repayments: { loanId: number; transactionAmount: number }[] = [];
    const savingsDue: { savingsId: number; transactionAmount: number | string; depositAccountType: number }[] = [];
    for (const group of this.savingsgroups ?? []) {
      for (const client of group.clients ?? []) {
        for (const saving of client.savings ?? []) {
          const t = { savingsId: saving.savingsId, transactionAmount: numberOrZero(saving.dueAmount), depositAccountType: depositTypeCode(saving.depositAccountType) };
          if ((t.transactionAmount as number) > 0) savingsDue.push(t);
        }
        for (const loan of client.loans ?? []) {
          repayments.push({ loanId: loan.loanId, transactionAmount: loanTotalDue(loan) });
        }
      }
    }
    this.formData.bulkRepaymentTransactions = repayments;
    this.formData.bulkSavingsDueTransactions = savingsDue;
    const saved = () => {
      this.storage.set('Success', true);
      this.nav.reload();
    };
    if (this.centerOrGroupResource === 'centerResource') {
      quiet(this.api.entityCommand('centers', this.centerId ?? '', 'saveCollectionSheet', this.formData), saved);
    } else if (this.centerOrGroupResource === 'groupResource') {
      quiet(this.api.entityCommand('groups', this.groupId ?? '', 'saveCollectionSheet', this.formData), saved);
    }
  }
}
