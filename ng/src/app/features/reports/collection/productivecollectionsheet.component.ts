import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { LocaleService } from '../../../core/locale.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { LegacyDates, ReportsNavigation, legacyCompare, quiet } from '../reports-common';
import { CollectionApi, CollectionSheet, MeetingFallCenter, defaultAttendance } from './collection.api';

export interface ProductTotal {
  productId: number;
  transactionAmount: number;
  disbursementAmount: number;
}

export interface GroupProductTotals {
  groupId: number;
  loanProductArrayDup: ProductTotal[];
}

export interface ProductiveSheetForm {
  dateFormat?: string;
  locale?: string;
  calendarId?: number;
  transactionDate?: string;
  clientsAttendance?: unknown;
  bulkDisbursementTransactions?: unknown[];
  bulkRepaymentTransactions?: { loanId: number; transactionAmount: unknown }[];
}

/** Per-group and centre totals per loan product, and the repayments to post (ProductiveCollectionSheetController.total). */
export function productiveTotals(data: CollectionSheet): {
  bulkRepaymentTransactions: { loanId: number; transactionAmount: unknown }[];
  groupTotal: GroupProductTotals[];
  grandTotal: ProductTotal[];
} {
  const products: ProductTotal[] = (data.loanProducts ?? []).map((p) => ({ productId: p.id, transactionAmount: 0, disbursementAmount: 0 }));
  const bulkRepaymentTransactions: { loanId: number; transactionAmount: unknown }[] = [];
  const groupTotal: GroupProductTotals[] = [];
  for (const group of data.groups ?? []) {
    const dup = products.map((p) => ({ ...p }));
    for (const client of group.clients) {
      for (const loan of client.loans ?? []) {
        if ((loan.totalDue as number) > 0) {
          bulkRepaymentTransactions.push({ loanId: loan.loanId, transactionAmount: loan.totalDue });
        }
        for (const p of dup) {
          if (p.productId == loan.productId) {
            if (loan.chargesDue) {
              p.transactionAmount = Number(p.transactionAmount + Number(loan.totalDue) + Number(loan.chargesDue));
              p.transactionAmount = Math.ceil(p.transactionAmount * 100) / 100;
            } else {
              p.transactionAmount = Number(p.transactionAmount + Number(loan.totalDue));
            }
          }
        }
      }
    }
    groupTotal.push({ groupId: group.groupId, loanProductArrayDup: dup });
  }
  const grandTotal = products.map((p) => ({ ...p }));
  for (const g of groupTotal) {
    for (const p of g.loanProductArrayDup) {
      for (const t of grandTotal) {
        if (p.productId == t.productId) {
          t.transactionAmount = t.transactionAmount + p.transactionAmount;
          t.disbursementAmount = t.disbursementAmount + p.disbursementAmount;
        }
      }
    }
  }
  return { bulkRepaymentTransactions, groupTotal, grandTotal };
}

/**
 * `#/productivesheet/:officeId/:officeName/:meetingDate/:staffId` (S9-R012). Port of
 * `views/collection/productivecollectionsheet.html` + ProductiveCollectionSheetController: the loan officer's centres
 * meeting on that date as tabs, each centre's sheet (POST /centers/:id?command=generateCollectionSheet) with group and
 * centre totals; "Submit and next centre" saves and moves on, and after the last one returns to `#/entercollectionsheet`.
 */
@Component({
  selector: 'mifos-r-productivecollectionsheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './productivecollectionsheet.html',
})
export class ProductivecollectionsheetComponent implements OnInit {
  readonly officeId = input<string | null>(null);
  readonly officeName = input<string | null>(null);
  readonly meetingDate = input<string | null>(null);
  readonly staffId = input<string | null>(null);
  private readonly api = inject(CollectionApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dates = inject(LegacyDates);
  private readonly storage = inject(LocalStorageService);
  private readonly locale = inject(LocaleService);
  readonly cmp = legacyCompare;

  submitNextShow = true;
  submitShow = false;
  details = false;
  noData = true;
  staffCenterData: MeetingFallCenter[] = [];
  selectedTab: number | undefined;
  centerId: number | undefined;
  calendarId: number | undefined;
  formData: ProductiveSheetForm = {};
  collectionsheetdata: CollectionSheet | undefined;
  bulkRepaymentTransactions: { loanId: number; transactionAmount: unknown }[] = [];
  groupTotal: GroupProductTotals[] = [];
  grandTotal: ProductTotal[] = [];
  private centerIdArray: { id: number; calendarId: number }[] = [];
  private submittedStaffId: { id: number }[] = [];

  ngOnInit(): void {
    const staffId = this.staffId();
    const params = {
      locale: this.storage.languageCode(),
      dateFormat: this.locale.df,
      meetingDate: this.meetingDate(),
      officeId: this.officeId(),
      staffId: staffId === 'undefined' ? null : staffId,
    };
    quiet(this.api.meetingFallCenters(params), (data) => {
      if (data[0]) {
        this.staffCenterData = data[0].meetingFallCenters;
        this.centerIdArray = this.staffCenterData.map((c) => ({ id: c.id, calendarId: c.collectionMeetingCalendar.id }));
        const first = data[0].meetingFallCenters[0];
        this.getAllGroupsByCenter(first.id, first.collectionMeetingCalendar.id);
      }
    });
  }

  detailsShow(): void {
    this.details = !this.details;
  }

  getAllGroupsByCenter(centerId: number, calendarId: number): void {
    this.submitNextShow = true;
    this.submitShow = false;
    if (this.centerIdArray.length - 1 === this.submittedStaffId.length || this.centerIdArray.length === 1) {
      this.submitNextShow = false;
      this.submitShow = true;
    }
    this.selectedTab = centerId;
    this.centerId = centerId;
    this.calendarId = calendarId;
    this.formData = {
      dateFormat: this.locale.df,
      locale: this.storage.languageCode(),
      calendarId,
      transactionDate: this.meetingDate() ?? undefined,
    };
    if (this.submittedStaffId.some((s) => centerId == s.id)) {
      this.submitNextShow = false;
      this.submitShow = false;
    }
    quiet(this.api.entityCommand('centers', centerId, 'generateCollectionSheet', this.formData), (data) => {
      this.collectionsheetdata = data;
      if ((data.groups ?? []).length > 0) {
        this.noData = false;
      }
      for (const g of data.groups ?? []) defaultAttendance(g.clients);
      this.total(data);
    });
  }

  bulkRepaymentTransactionAmountChange(): void {
    if (this.collectionsheetdata) {
      this.total(this.collectionsheetdata);
    }
  }

  private total(data: CollectionSheet): void {
    const t = productiveTotals(data);
    this.bulkRepaymentTransactions = t.bulkRepaymentTransactions;
    this.groupTotal = t.groupTotal;
    this.grandTotal = t.grandTotal;
  }

  viewFullScreen(): void {
    void document.getElementById('productive_sheet')?.requestFullscreen?.();
  }

  submit(): void {
    this.formData.calendarId = this.calendarId;
    this.formData.dateFormat = this.locale.df;
    this.formData.locale = this.storage.languageCode();
    this.formData.transactionDate = this.dates.format(this.meetingDate(), this.locale.df);
    this.formData.clientsAttendance = undefined;
    this.formData.bulkDisbursementTransactions = [];
    this.formData.bulkRepaymentTransactions = this.bulkRepaymentTransactions;
    quiet(this.api.entityCommand('centers', this.centerId as number, 'saveCollectionSheet', this.formData), () => {
      this.centerIdArray.forEach((c, i) => {
        if (this.centerId === c.id && this.centerIdArray.length >= 1) {
          this.staffCenterData[i].submitted = true;
          this.submittedStaffId.push({ id: this.staffCenterData[i].id });
        }
      });
      if (this.centerIdArray.length === this.submittedStaffId.length) {
        this.nav.go('/entercollectionsheet');
      }
      if (this.centerIdArray.length - 1 === this.submittedStaffId.length) {
        this.submitNextShow = false;
        this.submitShow = true;
      }
      const next = this.staffCenterData.find((c) => !c.submitted);
      if (next) {
        this.getAllGroupsByCenter(next.id, next.collectionMeetingCalendar.id);
      }
    });
  }
}
