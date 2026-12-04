import { ChangeDetectionStrategy, Component, ElementRef, EnvironmentInjector, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PaginationComponent } from '../../shared/pagination.component';
import { AngularNumberPipe, DateFormatPipe, formatFineractDate } from '../../shared/pipes';
import { ActiveModal, CollapseDirective, ModalService, TabDirective, TabsetComponent, TypeaheadDirective } from '../../shared/ui-bootstrap';
import { PermissionService } from '../../core/permission.service';
import { matchesFilter } from '../offices/office-list.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const TASKS_PER_PAGE = 15;

/** AngularJS object-pattern filter `{active: 'false', status: {value: 'Pending'}}` used for client approvals. */
export function pendingClient(c: Row): boolean {
  return String(c['active']).toLowerCase().includes('false') && String(c['status']?.['value'] ?? '').toLowerCase().includes('pending');
}

/** `{status: {waitingForDisbursal: 'true'}}` used for the disbursal list. */
export function waitingForDisbursal(l: Row): boolean {
  return String(l['status']?.['waitingForDisbursal']).toLowerCase().includes('true');
}

/** `_.groupBy(clients, 'officeName')`, keeping first-seen office order. */
export function groupByOffice(clients: Row[]): { officeName: string; clients: Row[] }[] {
  const map = new Map<string, Row[]>();
  for (const c of clients) {
    const key = String(c['officeName']);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(c);
  }
  return [...map.entries()].map(([officeName, list]) => ({ officeName, clients: list }));
}

/** Pending-approval loans (status.pendingApproval) attached to their client's (or group's) office; offices without loans dropped. */
export function officesWithPendingLoans(offices: Row[], loans: Row[]): Row[] {
  const byId = new Map<unknown, Row>();
  const copies: Row[] = offices.map((o) => ({ ...o, loans: [] as Row[] }));
  copies.forEach((o) => byId.set(o['id'], o));
  for (const loan of loans) {
    if (loan['status']?.['pendingApproval']) {
      const officeId = loan['clientOfficeId'] ?? (loan['group'] ? loan['group']['officeId'] : undefined);
      byId.get(officeId)?.['loans'].push(loan);
    }
  }
  return copies.filter((o) => o['loans'].length > 0);
}

/** The selected ids of a checkbox map (`{id: true}`), in insertion order. */
export function selectedIds(map: Record<string, boolean>): string[] {
  return Object.entries(map)
    .filter(([, v]) => v == true)
    .map(([k]) => k);
}

/** Batch request bodies like TaskController (requestId from 1, relativeUrl, POST, JSON body). */
export function batchRequests(ids: string[], url: (id: string) => string, body: unknown): Row[] {
  return ids.map((id, i) => ({ requestId: i + 1, relativeUrl: url(id), method: 'POST', body: JSON.stringify(body) }));
}

/** Confirmation dialogs of views/tasks.html (approve/delete checker, approve/disburse loan, reschedule). */
@Component({
  selector: 'mifos-task-confirm',
  standalone: true,
  imports: [TranslatePipe, ApiValidateComponent],
  template: `
    <div class="modal-header silver">
      <h3 class="bolder">{{ heading | translate }}</h3>
    </div>
    <div class="modal-body">
      <mifos-api-validate />
      <br />
      <button class="btn btn-outline-secondary" (click)="modal.dismiss('cancel')">{{ noLabel | translate }}</button>
      <button class="btn btn-primary" (click)="confirm()">{{ yesLabel | translate }}</button>
    </div>
  `,
})
export class TaskConfirmComponent {
  readonly modal = inject(ActiveModal);
  heading = '';
  noLabel = 'label.button.cancel';
  yesLabel = 'label.button.confirm';
  onConfirm: () => void = () => undefined;
  confirm(): void {
    this.onConfirm();
  }
}

/** The "approveclient.html" dialog: activation date (today only) and confirm. */
@Component({
  selector: 'mifos-task-approve-client',
  standalone: true,
  imports: [TranslatePipe, ApiValidateComponent, DatePopDirective, ReactiveFormsModule, ...LEGACY_SELECT],
  template: `
    <div class="modal-header silver">
      <h3 class="bolder">{{ 'label.heading.enterclientsactivationdate' | translate }}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</h3>
    </div>
    <div class="modal-body modal-big">
      <mifos-api-validate />
      <br />
      <input type="text" mifosDatePop [formControl]="date" [minDate]="today" [maxDate]="today" />
    </div>
    <div class="modal-footer">
      <button class="btn btn-outline-secondary" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
      <button class="btn btn-primary" (click)="onApprove(date.value)">{{ 'label.button.confirm' | translate }}</button>
    </div>
  `,
})
export class TaskApproveClientComponent {
  readonly modal = inject(ActiveModal);
  readonly today = new Date();
  readonly date = new FormControl<Date | string | null>(new Date());
  onApprove: (date: Date | string | null) => void = () => undefined;
}

/**
 * Route `#/tasks` (S1-R009). Port of views/tasks.html + TaskController.js: checker inbox (search by user, advanced
 * search, approve / delete / reject), client approval by office, loan approval by office, loan disbursal and loan
 * reschedule approval, each with select-all checkboxes, 15-row pagination and the baseline batch requests.
 */
@Component({
  selector: 'mifos-tasks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [
    TranslatePipe,
    ReactiveFormsModule,
    ApiValidateComponent,
    DatePopDirective,
    HasPermissionDirective,
    PaginationComponent,
    DateFormatPipe,
    AngularNumberPipe,
    TabsetComponent,
    TabDirective,
    CollapseDirective,
    TypeaheadDirective, ...LEGACY_SELECT
  ],
  templateUrl: './tasks.component.html',
})
export class TasksComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);
  private readonly modals = inject(ModalService);
  private readonly env = inject(EnvironmentInjector);
  private readonly permissions = inject(PermissionService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly perPage = TASKS_PER_PAGE;
  readonly checkerTemplate = signal<Row | null>(null);
  readonly searchData = signal<Row[] | null>(null);
  readonly groupedClients = signal<{ officeName: string; clients: Row[] }[]>([]);
  readonly loanOffices = signal<Row[]>([]);
  readonly loans = signal<Row[]>([]);
  readonly rescheduleData = signal<Row[]>([]);
  readonly isCollapsed = signal(true);
  readonly filterText = signal('');
  readonly filterText1 = signal('');
  readonly filterText2 = signal('');
  readonly pages = signal<Record<string, number>>({});
  checkData: Record<string, boolean> = {};
  approveData: Record<string, boolean> = {};
  loanTemplate: Record<string, boolean> = {};
  loanDisbursalTemplate: Record<string, boolean> = {};
  rescheduleChecks: Record<string, boolean> = {};
  readonly dateFrom = new FormControl<Date | string | null>(null);
  readonly dateTo = new FormControl<Date | string | null>(null);
  formData: Row = {};
  private userTypeahead = false;
  private readonly userInput = viewChild<ElementRef<HTMLInputElement>>('userInput');
  private offscroll: (() => void) | null = null;

  readonly appUsers = computed(() => (this.checkerTemplate()?.['appUsers'] as Row[]) ?? []);
  readonly userLabel = (u: Row) => String(u['username']);
  readonly hidden = (perm: string) => !this.permissions.isVisible(perm);
  readonly disbursalLoans = computed(() => this.loans().filter(waitingForDisbursal).filter((l) => matchesFilter(l, this.filterText2())));
  readonly rescheduleRows = computed(() => this.rescheduleData().filter((r) => matchesFilter(r, this.filterText2())));

  ngOnInit(): void {
    this.api.get<Row[]>('rescheduleloans', { command: 'pending' }).subscribe({ next: (d) => this.rescheduleData.set(d), error: () => undefined });
    this.api.get<Row>('makercheckers/searchtemplate').subscribe({ next: (d) => this.checkerTemplate.set(d), error: () => undefined });
    this.api.get<Row[]>('makercheckers').subscribe({ next: (d) => this.searchData.set(d), error: () => undefined });
    this.loadLoans();
    this.api.get<Row>('clients', { limit: 1000, status: 'pending' }).subscribe({
      next: (d) => this.groupedClients.set(groupByOffice(d['pageItems'] ?? [])),
      error: () => undefined,
    });
    this.bindHeadAffix();
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  ngOnDestroy(): void {
    this.offscroll?.();
  }

  /** The baseline's sticky toolbar: fixed while the reskin container is scrolled past 100 px. */
  private bindHeadAffix(): void {
    const container = document.getElementById('mifos-reskin-ui-container');
    if (!container) return;
    const handler = () => {
      document.querySelectorAll<HTMLElement>('.head-affix').forEach((el) => {
        if (container.scrollTop > 100) Object.assign(el.style, { position: 'fixed', top: '50px', width: '80%' });
        else Object.assign(el.style, { position: 'static', width: '100%' });
      });
    };
    container.addEventListener('scroll', handler);
    this.offscroll = () => container.removeEventListener('scroll', handler);
  }

  private loadLoans(): void {
    forkJoin([this.api.get<Row[]>('offices'), this.api.get<Row>('loans', { limit: '1000', sqlSearch: 'l.loan_status_id in (100,200)' })]).subscribe({
      next: ([offices, loanData]) => {
        const items = loanData['pageItems'] ?? [];
        this.loans.set(items);
        this.loanOffices.set(officesWithPendingLoans(offices, items));
      },
      error: () => undefined,
    });
  }

  page(id: string): number {
    return this.pages()[id] ?? 1;
  }

  setPage(id: string, p: number): void {
    this.pages.set({ ...this.pages(), [id]: p });
  }

  slice<T>(list: T[], id: string): T[] {
    const start = (this.page(id) - 1) * this.perPage;
    return list.slice(start, start + this.perPage);
  }

  filtered(list: Row[], text: string): Row[] {
    return list.filter((r) => matchesFilter(r, text));
  }

  pendingClients(list: Row[]): Row[] {
    return list.filter(pendingClient).filter((c) => matchesFilter(c, this.filterText()));
  }

  // ---- checkbox helpers (…AllCheckBoxesClicked / …AllCheckBoxesMet)
  allChecked(map: Record<string, boolean>, rows: Row[]): boolean {
    return rows.length > 0 ? rows.every((r) => map[r['id']] == true) : true;
  }

  toggleAll(map: Record<string, boolean>, rows: Row[]): void {
    const value = !this.allChecked(map, rows);
    rows.forEach((r) => (map[r['id']] = value));
  }

  check(map: Record<string, boolean>, id: unknown, event: Event): void {
    map[String(id)] = (event.target as HTMLInputElement).checked;
  }

  // ---- checker inbox
  viewUser(user: Row): void {
    this.userTypeahead = true;
    this.formData['user'] = user['id'];
  }

  search(): void {
    this.isCollapsed.set(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dateFilter = this.bridge.dateFilter() as any;
    const fmt = (v: Date | string | null) => (dateFilter ? dateFilter(v, 'yyyy-MM-dd') : formatFineractDate(v, 'yyyy-MM-dd', null));
    const params: Row = {};
    if (this.formData['action']) params['actionName'] = this.formData['action'];
    if (this.formData['entity']) params['entityName'] = this.formData['entity'];
    if (this.formData['resourceId']) params['resourceId'] = this.formData['resourceId'];
    if (this.formData['user']) params['makerId'] = this.formData['user'];
    if (this.dateFrom.value) params['makerDateTimeFrom'] = fmt(this.dateFrom.value);
    if (this.dateTo.value) params['makerDateTimeto'] = fmt(this.dateTo.value);
    this.api.get<Row[]>('makercheckers', params).subscribe({
      next: (d) => {
        this.searchData.set(d);
        if (this.userTypeahead) {
          this.formData['user'] = '';
          this.userTypeahead = false;
          const input = this.userInput()?.nativeElement;
          if (input) input.value = '';
        }
      },
      error: () => undefined,
    });
  }

  private confirm(heading: string, yes: string, no: string, onConfirm: (modal: ActiveModal) => void): void {
    this.modals.open(
      TaskConfirmComponent,
      (d) => {
        d.heading = heading;
        d.yesLabel = yes;
        d.noLabel = no;
        d.onConfirm = () => onConfirm(d.modal);
      },
      this.env,
    );
  }

  approveOrRejectChecker(action: 'approve' | 'reject'): void {
    this.confirm('label.heading.approve', 'label.heading.yes', 'label.heading.no', (modal) => {
      const ids = selectedIds(this.checkData);
      let done = 0;
      ids.forEach((id) =>
        this.api.post(`makercheckers/${id}`, {}, { command: action }).subscribe({
          next: () => ++done === ids.length && this.search(),
          error: () => ++done === ids.length && this.search(),
        }),
      );
      this.checkData = {};
      modal.close('approve');
    });
  }

  deleteChecker(): void {
    this.confirm('label.heading.delete', 'label.heading.yes', 'label.heading.no', (modal) => {
      const ids = selectedIds(this.checkData);
      let done = 0;
      ids.forEach((id) =>
        this.api.delete(`makercheckers/${id}`).subscribe({
          next: () => ++done === ids.length && this.search(),
          error: () => ++done === ids.length && this.search(),
        }),
      );
      this.checkData = {};
      modal.close('delete');
    });
  }

  routeTo(id: unknown): void {
    this.bridge.navigate('viewcheckerinbox/' + id);
  }

  routeToClient(id: unknown): void {
    this.bridge.navigate('viewclient/' + id);
  }

  // ---- client approval
  approveClient(): void {
    const items = this.approveData;
    this.modals.open(
      TaskApproveClientComponent,
      (d) => {
        d.onApprove = (act) => {
          const df = this.storage.dateFormat();
          const activate = {
            activationDate: act instanceof Date ? formatFineractDate(act, df, this.bridge.dateFilter()) : act,
            dateFormat: df,
            locale: this.storage.languageCode(),
          };
          const ids = selectedIds(items);
          const requests = batchRequests(ids, (id) => 'clients/' + id + '?command=activate', activate);
          this.api.post<Row[]>('batches', requests).subscribe({
            next: (data) => {
              if (data.length >= ids.length) this.bridge.reloadRoute();
            },
            error: () => undefined,
          });
          this.approveData = {};
          d.modal.close('delete');
        };
      },
      this.env,
    );
  }

  // ---- loan approval / disbursal / reschedule (formData shared like the baseline)
  private bulkLoanCommand(map: Record<string, boolean>, url: (id: string) => string, dateKey: string): void {
    this.formData[dateKey] = formatFineractDate(new Date(), this.storage.dateFormat(), this.bridge.dateFilter());
    this.formData['dateFormat'] = this.storage.dateFormat();
    this.formData['locale'] = this.storage.languageCode();
    const ids = selectedIds(map);
    const body = { ...this.formData };
    this.api.post<Row[]>('batches', batchRequests(ids, url, body)).subscribe({
      next: (data) => {
        data.forEach((r) => {
          try {
            const parsed = JSON.parse(r['body']);
            map[parsed['loanId'] ?? parsed['resourceId']] = false;
          } catch {
            /* keep */
          }
        });
        this.loadLoans();
      },
      error: () => undefined,
    });
  }

  approveLoan(): void {
    this.confirm('label.heading.approve', 'label.button.confirm', 'label.button.cancel', (modal) => {
      this.bulkLoanCommand(this.loanTemplate, (id) => 'loans/' + id + '?command=approve', 'approvedOnDate');
      this.bridge.reloadRoute();
      modal.close('approve');
    });
  }

  disburseLoan(): void {
    this.confirm('label.heading.rescheduleloan', 'label.button.confirm', 'label.button.cancel', (modal) => {
      this.bulkLoanCommand(this.loanDisbursalTemplate, (id) => 'loans/' + id + '?command=disburse', 'actualDisbursementDate');
      this.bridge.reloadRoute();
      modal.close('disburse');
    });
  }

  approveBulkLoanReschedule(): void {
    this.confirm('label.heading.rescheduleloan', 'label.button.confirm', 'label.button.cancel', (modal) => {
      this.bulkLoanCommand(this.rescheduleChecks, (id) => 'rescheduleloans/' + id + '?command=approve', 'approvedOnDate');
      this.bridge.reloadRoute();
      modal.close('approveLoanReschedule');
    });
  }

  setFormData(key: string, event: Event): void {
    this.formData[key] = (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
