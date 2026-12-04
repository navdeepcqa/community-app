import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { LocalStorageService } from '../../../core/local-storage.service';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { OfficeOption, OrgLookupsApi } from '../org-lookups.api';
import { fieldContains } from '../org-shared';
import { Holiday, HolidaysApi } from './holidays.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/** AngularJS `orderBy:'fromDate'` on `[y, m, d]` arrays: compares `String(array)` case-insensitively, stable. */
export function orderByFromDate(list: Holiday[]): Holiday[] {
  return list
    .map((h, i) => ({ h, i, k: h.fromDate === undefined || h.fromDate === null ? '' : String(h.fromDate).toLowerCase() }))
    .sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i))
    .map((e) => e.h);
}

/**
 * Route `#/holidays` (S2-R007). Port of holidays.html + HolController.js: name filter and office choice kept in
 * `searchCriteria.holidays` ([text, officeId]), holidays of the chosen office sorted by start date, deleted holidays
 * hidden in place (they still take a slot on the page, as with `ng-show` inside `dir-paginate`).
 */
@Component({
  selector: 'mifos-holiday-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, ChosenDirective, HasPermissionDirective, PaginationComponent, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.manageholidays' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="row">
            <div class="col-md-5">
              <input
                [ngModel]="filterText()"
                (ngModelChange)="filterText.set($event)"
                type="text"
                class="form-control span marginbottom0px"
                (keyup)="onFilter()"
                [attr.placeholder]="'label.input.filterbyname' | translate"
                [attr.aria-label]="'label.input.filterbyname' | translate"
              />
            </div>
            <div class="col-md-5">
              <select
                name="office"
                id="office"
                class="form-select form-select-sm"
                [ngModel]="officeId()"
                (ngModelChange)="getHolidays($event)"
                chosen="offices()" [mifosChosen]="offices()"
                required
                [attr.aria-label]="'label.selectoffice' | translate"
              >
                <option class="displaynone" [ngValue]="null">{{ 'label.selectoffice' | translate }}</option>
                @for (office of offices(); track office.id) {
                  <option [ngValue]="office.id">{{ office.name }}</option>
                }
              </select>
            </div>
            <div class="col-md-2">
              <a href="#/createholiday" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_HOLIDAY'"
                ><i class="fa fa-plus "></i>{{ 'label.button.createholiday' | translate }}</a
              >
            </div>
          </div>
          <br />
          <div class=""></div>
          <br />
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.holidayname' | translate }}</th>
                <th>{{ 'label.heading.startdate' | translate }}</th>
                <th>{{ 'endDateSelect' | translate }}</th>
                <th>{{ 'label.heading.repaymentsheduleto' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (holiday of pageRows(); track holiday.id) {
                <tr class="pointer-main" [class.ng-hide]="holiday.status?.value === 'Deleted'">
                  <td class="pointer" (click)="routeTo(holiday.id)">{{ holiday.name }}</td>
                  <td class="pointer" (click)="routeTo(holiday.id)">{{ holiday.fromDate | dateFormat }}</td>
                  <td class="pointer" (click)="routeTo(holiday.id)">{{ holiday.toDate | dateFormat }}</td>
                  @if (holiday.repaymentsRescheduledTo === undefined || holiday.repaymentsRescheduledTo === null) {
                    <td class="pointer" (click)="routeTo(holiday.id)">{{ 'label.nextrepaymentdate' | translate }}</td>
                  } @else {
                    <td class="pointer" (click)="routeTo(holiday.id)">{{ holiday.repaymentsRescheduledTo | dateFormat }}</td>
                  }
                  <td class="pointer" (click)="routeTo(holiday.id)">{{ holiday.status?.value }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination
            [page]="page()"
            [totalItems]="filtered().length"
            [itemsPerPage]="perPage"
            (pageChange)="page.set($event)"
          />
        </div>
      </div>
    </div>
  `,
})
export class HolidayListComponent implements OnInit {
  private readonly api = inject(HolidaysApi);
  private readonly lookups = inject(OrgLookupsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly perPage = 15;
  readonly holidays = signal<Holiday[]>([]);
  readonly offices = signal<OfficeOption[]>([]);
  readonly filterText = signal('');
  readonly officeId = signal<number | null>(null);
  readonly page = signal(1);

  readonly filtered = computed(() =>
    orderByFromDate(this.holidays()).filter((h) => fieldContains(h.name, this.filterText())),
  );
  readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.perPage;
    return this.filtered().slice(start, start + this.perPage);
  });

  ngOnInit(): void {
    let criteria = this.criteria();
    if (!criteria) {
      criteria = [null, null];
      this.saveCriteria(criteria);
    }
    this.filterText.set(String(criteria[0] || ''));
    this.officeId.set((criteria[1] as number | null) ?? null);
    this.api.getAll(this.officeId()).subscribe((data) => this.holidays.set(data));
    this.lookups.offices().subscribe((data) => this.offices.set(data));
  }

  onFilter(): void {
    this.page.set(1);
    const criteria = this.criteria() ?? [null, null];
    criteria[0] = this.filterText();
    this.saveCriteria(criteria);
  }

  getHolidays(officeId: number | null): void {
    this.officeId.set(officeId);
    const criteria = this.criteria() ?? [null, null];
    criteria[1] = officeId;
    this.saveCriteria(criteria);
    this.api.getAll(officeId).subscribe((data) => {
      this.page.set(1);
      this.holidays.set(data);
    });
  }

  routeTo(id: number): void {
    this.bridge.navigate('/viewholiday/' + id);
  }

  private criteria(): (string | number | null)[] | null {
    const scope = this.bridge.scopeOf(this.host.nativeElement);
    const all = scope?.searchCriteria ?? this.storage.get<Record<string, unknown>>('searchCriteria');
    const value = all && typeof all === 'object' ? (all as Record<string, unknown>)['holidays'] : null;
    return Array.isArray(value) ? value : null;
  }

  private saveCriteria(value: (string | number | null)[]): void {
    const scope = this.bridge.scopeOf(this.host.nativeElement);
    if (scope?.searchCriteria && scope.saveSC) {
      scope.searchCriteria.holidays = value;
      scope.saveSC();
      return;
    }
    const stored = this.storage.get<Record<string, unknown>>('searchCriteria');
    const all = stored && typeof stored === 'object' ? stored : {};
    all['holidays'] = value;
    this.storage.set('searchCriteria', all);
  }
}
