import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { DateFormatPipe, StatusLookupPipe } from '../../shared/pipes';
import { CollapseDirective } from '../../shared/ui-bootstrap';
import { matchesFilter } from '../offices/office-list.component';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

type Panel = 'office' | 'officer' | 'center' | 'group' | 'client';

/**
 * Route `#/nav/offices` (S1-R010). Port of views/navigation/offices.html + NavigationController.js: drill down
 * office → loan officer → center → group → client with collapsible lists filtered by name, and the selected entity's
 * summary and accounts on the right. The Clients header toggles its panel (the original called an undefined function).
 * Baseline quirk kept: the `isNotClosed` account filter is undefined so all accounts show.
 */
@Component({
  selector: 'mifos-nav-offices',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, TranslatePipe, DateFormatPipe, StatusLookupPipe, CollapseDirective],
  templateUrl: './nav-offices.component.html',
})
export class NavOfficesComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly filterText = signal('');
  readonly offices = signal<Row[]>([]);
  readonly staffs = signal<Row[] | '' | undefined>(undefined);
  readonly centers = signal<Row[] | '' | undefined>(undefined);
  readonly groups = signal<Row[] | '' | undefined>(undefined);
  readonly clients = signal<Row[] | '' | undefined>(undefined);
  readonly office = signal<Row | ''>('');
  readonly staff = signal<Row | ''>('');
  readonly center = signal<Row | ''>('');
  readonly group = signal<Row | ''>('');
  readonly client = signal<Row | ''>('');
  readonly centerAccounts = signal<Row | null>(null);
  readonly groupAccounts = signal<Row | null>(null);
  readonly clientAccounts = signal<Row | null>(null);
  readonly summary = signal<Row | null>(null);
  readonly officeName = signal<string | undefined>(undefined);
  readonly loanOfficer = signal('');
  readonly centerName = signal('');
  readonly groupName = signal('');
  readonly clientName = signal('');
  readonly selectedOffice = signal<unknown>(undefined);
  readonly selectedStaff = signal<unknown>(undefined);
  readonly collapsed = signal<Record<Panel, boolean>>({ office: false, officer: true, center: true, group: true, client: true });

  ngOnInit(): void {
    this.api.get<Row>('offices/0').subscribe({
      next: (data) => {
        this.office.set(data);
        this.officeName.set(data['name']);
      },
      error: () => undefined,
    });
    this.api.get<Row[]>('offices').subscribe({ next: (d) => this.offices.set(d), error: () => undefined });
  }

  /** AngularJS `{{list.length}}`: '' → 0, undefined → empty. */
  count(value: Row[] | '' | undefined): number | '' {
    return Array.isArray(value) ? value.length : value === '' ? 0 : '';
  }

  filtered(list: Row[] | '' | null | undefined): Row[] {
    return Array.isArray(list) ? list.filter((r) => matchesFilter(r, this.filterText())) : [];
  }

  list(value: Row[] | '' | null | undefined): Row[] {
    return Array.isArray(value) ? value : [];
  }

  /** collapseOthers / collapseOfficerOthers / …: toggle one panel; opening it closes the others. */
  toggle(panel: Panel): void {
    this.filterText.set('');
    const state = { ...this.collapsed() };
    state[panel] = !state[panel];
    if (state[panel] == false) {
      for (const p of Object.keys(state) as Panel[]) {
        if (p !== panel) {
          state[p] = true;
        }
      }
    }
    this.collapsed.set(state);
  }

  private openOnly(panel: Panel): void {
    this.collapsed.set({ office: true, officer: true, center: true, group: true, client: true, [panel]: false });
  }

  officeSelected(officeId: unknown, name: string): void {
    this.officeName.set(name);
    this.selectedOffice.set(officeId);
    this.filterText.set('');
    this.staffs.set('');
    this.staff.set('');
    this.group.set('');
    this.center.set('');
    this.client.set('');
    this.centers.set('');
    this.clients.set('');
    this.groups.set('');
    this.openOnly('officer');
    this.loanOfficer.set('');
    this.centerName.set('');
    this.groupName.set('');
    this.clientName.set('');
    this.api.get<Row>(`offices/${officeId}`).subscribe({ next: (d) => this.office.set(d), error: () => undefined });
    this.api.get<Row[]>('staff', { officeId: officeId as string, status: 'all' }).subscribe({ next: (d) => this.staffs.set(d), error: () => undefined });
  }

  staffSelected(staffId: unknown, staffName: string): void {
    this.office.set('');
    this.group.set('');
    this.client.set('');
    this.filterText.set('');
    this.center.set('');
    this.centerName.set('');
    this.groupName.set('');
    this.clientName.set('');
    this.openOnly('center');
    this.clients.set('');
    this.groups.set('');
    this.api.get<Row>(`staff/${staffId}`, { status: 'all' }).subscribe({ next: (d) => this.staff.set(d), error: () => undefined });
    this.loanOfficer.set(staffName);
    this.selectedStaff.set(staffId);
    this.api
      .get<Row[]>('runreports/GroupNamesByStaff', { R_staffId: staffId as string, genericResultSet: 'false' })
      .subscribe({ next: (d) => this.centers.set(d), error: () => undefined });
  }

  centerSelected(centerId: unknown, centerName: string): void {
    this.office.set('');
    this.staff.set('');
    this.client.set('');
    this.group.set('');
    this.filterText.set('');
    this.groupName.set('');
    this.clientName.set('');
    this.clients.set('');
    this.centerName.set(centerName);
    this.openOnly('group');
    this.api.get<Row>(`centers/${centerId}`, { associations: 'groupMembers' }).subscribe({
      next: (d) => {
        this.groups.set(d['groupMembers']);
        this.center.set(d);
      },
      error: () => undefined,
    });
    this.api.get<Row>(`centers/${centerId}/accounts`).subscribe({ next: (d) => this.centerAccounts.set(d), error: () => undefined });
    this.api
      .get<Row[]>('runreports/GroupSummaryCounts', { genericResultSet: 'false', R_groupId: centerId as string })
      .subscribe({ next: (d) => this.summary.set(d[0]), error: () => undefined });
  }

  groupSelected(groupId: unknown, groupName: string): void {
    this.office.set('');
    this.filterText.set('');
    this.staff.set('');
    this.center.set('');
    this.client.set('');
    this.clientName.set('');
    this.groupName.set(groupName);
    this.openOnly('client');
    this.api.get<Row>(`groups/${groupId}`, { associations: 'all' }).subscribe({
      next: (d) => {
        this.group.set(d);
        this.clients.set(d['clientMembers']);
      },
      error: () => undefined,
    });
    this.api.get<Row>(`groups/${groupId}/accounts`).subscribe({ next: (d) => this.groupAccounts.set(d), error: () => undefined });
  }

  clientSelected(clientId: unknown, clientName: string): void {
    this.office.set('');
    this.filterText.set('');
    this.staff.set('');
    this.center.set('');
    this.group.set('');
    this.clientName.set(clientName);
    this.openOnly('client');
    this.api.get<Row>(`clients/${clientId}`).subscribe({ next: (d) => this.client.set(d), error: () => undefined });
    this.api.get<Row>(`clients/${clientId}/accounts`).subscribe({ next: (d) => this.clientAccounts.set(d), error: () => undefined });
  }

  /** The original called an undefined `collapseclientOthers()`; the Clients header now toggles like the other panels. */
  clientHeaderClicked(): void {
    this.toggle('client');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  r(value: Row | '' | null): any {
    return value || {};
  }
}
