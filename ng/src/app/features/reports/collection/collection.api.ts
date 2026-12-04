import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';
import { legacyParams } from '../reports-common';

export interface IdNameItem {
  id: number;
  name: string;
}

export interface LoanOfficer {
  id: number;
  displayName?: string;
  isLoanOfficer?: boolean;
}

export interface MeetingCalendar {
  id: number;
  recentEligibleMeetingDate?: number[];
}

export interface CenterDetails {
  id?: number;
  groupMembers?: IdNameItem[];
  collectionMeetingCalendar?: MeetingCalendar;
}

export interface GroupDetails {
  pageItems?: unknown;
  collectionMeetingCalendar?: MeetingCalendar;
}

export interface SheetCurrency {
  code?: string;
  displaySymbol?: string;
}

export interface SheetLoan {
  loanId: number;
  accountId?: string;
  productId: number;
  productShortName?: string;
  feeDue?: number;
  totalDue?: number | string;
  chargesDue?: number | string;
  currency?: SheetCurrency;
  /** Individual sheet: the per-loan payment details row. */
  showPaymentDetails?: boolean;
  paymentTypeId?: number | string;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
}

export interface SheetSaving {
  savingsId: number;
  accountId?: string;
  productId: number;
  productName?: string;
  dueAmount?: number | string;
  depositAccountType?: string;
  currency?: SheetCurrency;
  showPaymentDetails?: boolean;
  paymentTypeId?: number | string;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
}

export interface SheetClient {
  clientId: number;
  clientName?: string;
  attendanceType?: { id: number; value?: string };
  loans?: SheetLoan[];
  savings?: SheetSaving[];
}

export interface SheetGroup {
  groupId: number;
  groupName?: string;
  clients: SheetClient[];
}

/** A generated collection sheet (center/group sheet has `groups`, the individual sheet `clients`). */
export interface CollectionSheet {
  groups?: SheetGroup[];
  clients?: SheetClient[];
  loanProducts?: IdNameItem[];
  savingsProducts?: (IdNameItem & { depositAccountType?: string })[];
  attendanceTypeOptions?: { id: number; value: string }[];
  paymentTypeOptions?: IdNameItem[];
}

export interface MeetingFallCenter {
  id: number;
  name?: string;
  collectionMeetingCalendar: MeetingCalendar;
  /** Set once its sheet was saved on the productive collection sheet. */
  submitted?: boolean;
}

/**
 * `officeResource.getAllOffices`, `employeeResource.getAllEmployees` (`/staff`, always `status=all`),
 * `centerResource` / `groupResource` (lists, details, `?command=generateCollectionSheet|saveCollectionSheet`) and
 * `collectionSheetResource` (`/collectionsheet?command=…`).
 */
@Injectable({ providedIn: 'root' })
export class CollectionApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH;

  offices(): Observable<IdNameItem[]> {
    return this.http.get<IdNameItem[]>(`${this.base}/offices`);
  }

  loanOfficers(officeId: number): Observable<LoanOfficer[]> {
    return this.http.get<LoanOfficer[]>(`${this.base}/staff`, { params: legacyParams({ officeId, status: 'all' }) });
  }

  centers(params: Record<string, unknown>): Observable<IdNameItem[]> {
    return this.http.get<IdNameItem[]>(`${this.base}/centers`, { params: legacyParams(params) });
  }

  groups(params: Record<string, unknown>): Observable<IdNameItem[]> {
    return this.http.get<IdNameItem[]>(`${this.base}/groups`, { params: legacyParams(params) });
  }

  center(centerId: number, associations: string): Observable<CenterDetails> {
    return this.http.get<CenterDetails>(`${this.base}/centers/${centerId}`, { params: { associations } });
  }

  group(groupId: number, associations: string): Observable<GroupDetails> {
    return this.http.get<GroupDetails>(`${this.base}/groups/${groupId}`, { params: { associations } });
  }

  /** `centerResource.getAllMeetingFallCenters(params)` (GET /centers with the meeting date). */
  meetingFallCenters(params: Record<string, unknown>): Observable<{ meetingFallCenters: MeetingFallCenter[] }[]> {
    return this.http.get<{ meetingFallCenters: MeetingFallCenter[] }[]>(`${this.base}/centers`, { params: legacyParams(params) });
  }

  /** `POST /centers/:id?command=…` or `POST /groups/:id?command=…` (`id` 0 or '' as the controllers send it). */
  entityCommand(entity: 'centers' | 'groups', id: number | string, command: string, body: object): Observable<CollectionSheet> {
    const path = id === '' || id === null || id === undefined ? '' : '/' + id;
    return this.http.post<CollectionSheet>(`${this.base}/${entity}${path}`, body, { params: { command } });
  }

  collectionSheet(command: string, body: object): Observable<CollectionSheet> {
    return this.http.post<CollectionSheet>(`${this.base}/collectionsheet`, body, { params: { command } });
  }
}

/** `isNaN(x) ? 0 : x` as the controllers wrote it. */
export function numberOrZero(v: unknown): number | string {
  return isNaN(v as number) ? 0 : (v as number | string);
}

/** Principal+interest due plus charges, rounded up to cents. */
export function loanTotalDue(loan: SheetLoan): number {
  return Math.ceil((Number(numberOrZero(loan.totalDue)) + Number(numberOrZero(loan.chargesDue))) * 100) / 100;
}

/** `depositAccountType` code for the bulk savings transactions. */
export function depositTypeCode(type: string | undefined): number {
  return type == 'Saving Deposit' ? 100 : type == 'Recurring Deposit' ? 300 : 400;
}

/** Attendance "0" (not set) shows as present (1). */
export function defaultAttendance(clients: SheetClient[] | undefined, requireType = false): void {
  for (const client of clients ?? []) {
    if (requireType ? client.attendanceType && client.attendanceType.id === 0 : client.attendanceType!.id === 0) {
      client.attendanceType!.id = 1;
    }
  }
}
