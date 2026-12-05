import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ApiErrorStore } from '../../core/api-errors';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { DateFormatPipe } from '../../shared/pipes';
import { useLegacyFormat } from '../organization/org-shared';
import { MIN_2000 } from './client-form.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { TypeaheadComponent } from './s5-ui';
import { NavigationService } from '../../core/navigation.service';
import { PlainElementsDirective } from '../../shared/plain-elements.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

// eslint-disable-next-line eqeqeq
const eq = (a: unknown, b: unknown): boolean => a == b;

const REPEATS_OPTIONS = [
  { id: 1, value: 'daily' },
  { id: 2, value: 'weekly' },
  { id: 3, value: 'monthly' },
  { id: 4, value: 'yearly' },
];
const REPEATS_ON = [
  { name: 'MON', value: '1' },
  { name: 'TUE', value: '2' },
  { name: 'WED', value: '3' },
  { name: 'THU', value: '4' },
  { name: 'FRI', value: '5' },
  { name: 'SAT', value: '6' },
  { name: 'SUN', value: '7' },
];

/** `scope.selectedPeriod(period)` of the attach/edit meeting controllers. */
function periodOptions(period: unknown): { every: string[]; label: string } | null {
  // eslint-disable-next-line eqeqeq
  if (period == 1) return { every: ['1', '2', '3'], label: 'day(s)' };
  // eslint-disable-next-line eqeqeq
  if (period == 2) return { every: ['1', '2', '3', '4', '5'], label: 'week(s)' };
  // eslint-disable-next-line eqeqeq
  if (period == 3) return { every: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'], label: 'month(s)' };
  // eslint-disable-next-line eqeqeq
  if (period == 4) return { every: ['1', '2', '3'], label: 'year(s)' };
  return null;
}

/**
 * Route `#/attachmeeting/:id/:entityType` (S5-R024). Port of attachmeeting.html + AttachMeetingController.js: start
 * date, repeat options (daily/weekly/monthly/yearly, interval, weekday), POST `/:entityType/:id/calendars`.
 * As in the original, the "Repeat" checkbox starts unchecked while the repeat details show (the default model value is
 * the string 'true', which the checkbox does not treat as checked).
 */
@Component({
  selector: 'mifos-attach-meeting',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb" [class.ng-hide]="view().entityType !== 'groups'">
        <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + view().id">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.attachmeeting' | translate }}</li>
      </ul>
      <ul class="breadcrumb" [class.ng-hide]="view().entityType !== 'centers'">
        <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + view().id">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.attachmeeting' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <form ngNativeValidate (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label offset2"><h3>{{ 'label.heading.attachmeeting' | translate }}</h3></label>
              <table class="width40">
                <tbody><tr>
                  <td class="width40">
                    <label class="col-form-label text-sm-end">{{ 'label.input.meetingstartdate' | translate }} <span class="required">*</span></label>
                  </td>
                  <td class="width60">
                    <input ng-model="first.date" id="startDate" type="text" mifosDatePop [attr.name]="'startDate'" [name]="'startDate'" [(ngModel)]="startDate" [minDate]="min2000" [maxDate]="max2050" class="form-control" />
                  </td>
                </tr>
                <tr>
                  <td>
                    <label class="col-form-label text-sm-end">{{ 'label.input.repeat' | translate }} </label>
                  </td>
                  <td>
                    <input ng-model="formData.repeating" type="checkbox" [checked]="formData.repeating === true" (change)="formData.repeating = $any($event.target).checked" />
                  </td>
                </tr></tbody>
              </table>
              <span [class.ng-hide]="!formData.repeating"
                ><label class="form-label offset2 paddedtop"><h4 class="paddedleft paddedtop">{{ 'label.heading.repeatdetails' | translate }}</h4></label></span
              >
              <table class="width40" [class.ng-hide]="!formData.repeating">
                <tbody><tr>
                  <td class="width30">
                    <label class="form-label">{{ 'label.input.repeats' | translate }} </label>
                    <select ng-model="formData.frequency" mifosNgOptions class="form-select-sm form-select" [name]="'frequency'" [compareWith]="eq" [(ngModel)]="formData.frequency" (ngModelChange)="selectedPeriod($event)">
                      @for (o of repeatsOptions(); track o.id) {
                        <option [ngValue]="o.id">{{ o.value }}</option>
                      }
                    </select>
                  </td>
                  <td class="width30 paddedleft">
                    <label class="form-label">{{ 'label.input.repeatsevery' | translate }} </label>
                    <select ng-model="formData.interval" mifosNgOptions class="form-select-sm form-select" [name]="'interval'" [compareWith]="eq" [(ngModel)]="formData.interval">
                      @for (o of repeatsEveryOptions(); track o) {
                        <option [ngValue]="o">{{ o }}</option>
                      }
                    </select>
                  </td>
                  <td class="width40">
                    <label class="paddedtop25px">{{ periodValue() }} </label>
                  </td>
                </tr></tbody>
              </table>
              <table width="40%">
                <tbody><tr [class.ng-hide]="!formData.repeating">
                  @for (o of repeatsOnOptions(); track o.value) {
                    <td [class.ng-hide]="formData.frequency != '2'">
                      <input type="radio" name="repeatsOnDay" [checked]="formData.repeatsOnDay == o.value" (change)="formData.repeatsOnDay = o.value" />
                      {{ o.name }} <br />
                    </td>
                    <td></td>
                  }
                </tr></tbody>
              </table>
            </div>
            <div class="offset-md-1">
              <a [class.ng-hide]="view().entityType !== 'groups'" [attr.href]="'#/viewgroup/' + view().id" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }} </a>
              <a id="cancel" [class.ng-hide]="view().entityType !== 'centers'" [attr.href]="'#/viewcenter/' + view().id" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }} </a>
              <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_MEETING'">
                {{ 'label.button.save' | translate }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class AttachMeetingComponent implements OnInit {
  readonly id = input.required<string>();
  readonly entityType = input.required<string>();
  /** `scope.entityType/groupOrCenterId`: set only once the template loads, as in the legacy controller. */
  readonly view = signal<{ entityType: string; id: string }>({ entityType: '', id: '' });
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly min2000 = MIN_2000;
  readonly max2050 = new Date(2050, 0, 1);
  /** Set in the template callback, as in AttachMeetingController (empty selects if the template fails). */
  readonly repeatsOptions = signal<typeof REPEATS_OPTIONS>([]);
  readonly repeatsEveryOptions = signal<string[]>([]);
  readonly repeatsOnOptions = signal<typeof REPEATS_ON>([]);
  readonly periodValue = signal('');
  formData: any = {};
  startDate: unknown = undefined;

  ngOnInit(): void {
    this.api.get([this.entityType(), this.id(), 'calendars', 'template']).pipe(quiet()).subscribe(() => {
      this.view.set({ entityType: this.entityType(), id: this.id() });
      this.repeatsOptions.set(REPEATS_OPTIONS);
      this.repeatsEveryOptions.set(['1', '2', '3']);
      this.periodValue.set('day(s)');
      this.formData = { repeating: 'true', frequency: REPEATS_OPTIONS[0].id, interval: '1' };
    });
  }

  selectedPeriod(period: unknown): void {
    const p = periodOptions(period);
    if (!p) {
      return;
    }
    this.repeatsEveryOptions.set(p.every);
    this.periodValue.set(p.label);
    // eslint-disable-next-line eqeqeq
    if (period == 2) {
      this.formData.repeatsOnDay = '1';
      this.repeatsOnOptions.set(REPEATS_ON);
    }
  }

  submit(): void {
    const body = this.formData;
    body.startDate = this.fmt.date(this.startDate);
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.typeId = '1';
    let back = '';
    if (this.entityType() === 'groups') {
      body.title = 'groups_' + this.id() + '_CollectionMeeting';
      back = '/viewgroup/';
    } else if (this.entityType() === 'centers') {
      body.title = 'centers_' + this.id() + '_CollectionMeeting';
      back = '/viewcenter/';
    }
    this.api.post([this.entityType(), this.id(), 'calendars'], body).subscribe({
      next: () => this.nav.go(back + this.id()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/editcalendar/:entityType/:groupOrCenterId/:calendarId` (S5-R026). Port of editmeeting.html +
 * EditMeetingController.js: repeat settings loaded from the calendar, "changes effective from" date, PUT
 * `/:entityType/:id/calendars/:calendarId`. The `<alert>` element is not a UI Bootstrap 1.x directive, so its warning
 * text renders as plain text, as in the original.
 */
@Component({
  selector: 'mifos-edit-meeting',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective, PlainElementsDirective],
  template: `
    <div class="col-md-12">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
        <li [class.ng-hide]="view().entityType !== 'groups'" class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + view().groupOrCenterId">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        <li [class.ng-hide]="view().entityType !== 'centers'" class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + view().groupOrCenterId">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.editmeeting' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <form ngNativeValidate (ngSubmit)="submit()" class="card card-body bg-light mb-4">
        <fieldset>
          <legend>
            {{ 'label.heading.editmeeting' | translate }}
            <span class="float-end">
              <a class="btn btn-primary" [attr.href]="'#/editcalendarbasedonmeetingdates/' + view().entityType + '/' + view().groupOrCenterId + '/' + view().calendarId">{{
                'label.button.editcalendarbasedonmeetingdates' | translate
              }}</a></span
            >
          </legend>
          <div class="row mb-3">
            <alert type="danger" class="px-0">{{ 'warning.msg.calendar.update.note' | translate }} </alert>
          </div>
          <div class="row mb-3" [class.ng-hide]="!formData.repeating">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.heading.meetingdetails' | translate }}</label>
            <div class="col-sm-10 row mx-0">
              <label class="col-form-label text-sm-end col-md-1">{{ 'label.input.repeats' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="formData.frequency" mifosNgOptions class="form-select-sm form-select" [name]="'frequency'" [compareWith]="eq" [(ngModel)]="formData.frequency" (ngModelChange)="selectedPeriod($event)">
                  @for (o of repeatsOptions(); track o.id) {
                    <option [ngValue]="o.id">{{ o.value }}</option>
                  }
                </select>
              </div>
              <label class="col-form-label text-sm-end col-md-2">{{ 'label.input.repeatsevery' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="formData.interval" mifosNgOptions class="form-select-sm form-select" [name]="'interval'" [compareWith]="eq" [(ngModel)]="formData.interval">
                  @for (o of repeatsEveryOptions(); track o) {
                    <option [ngValue]="o">{{ o }}</option>
                  }
                </select>
              </div>
              <label class="col-form-label text-sm-end col-md-1">{{ periodValue() }}</label>
            </div>
          </div>
          <div class="row mb-3" [class.ng-hide]="!formData.repeating">
            <div class="col-md-6 offset-md-2 row mx-0">
              @for (o of repeatsOnOptions(); track o.value) {
                <div [class.ng-hide]="formData.frequency != 2" class="col-md-1">
                  <input type="radio" name="repeatsOnDay" [checked]="formData.repeatsOnDay == o.value" (change)="formData.repeatsOnDay = o.value" />
                  {{ o.name }} <br />
                </div>
              }
            </div>
          </div>
          <br />
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-4">{{ 'label.input.calendar.changes.effective.from' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="first.date" id="startDate" type="text" mifosDatePop [attr.name]="'startDate'" [name]="'startDate'" [(ngModel)]="startDate" [minDate]="min2000" [maxDate]="restrictDate" class="form-control" />
            </div>
          </div>
          <div class="offset-md-2">
            <a id="cancel" [class.ng-hide]="view().entityType !== 'groups'" class="btn btn-outline-secondary" [attr.href]="'#/viewgroup/' + view().groupOrCenterId">{{ 'label.button.cancel' | translate }}</a>
            <a [class.ng-hide]="view().entityType === 'groups'" class="btn btn-outline-secondary" [attr.href]="'#/viewcenter/' + view().groupOrCenterId">{{ 'label.button.cancel' | translate }}</a>
            <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_MEETING'">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class EditMeetingComponent implements OnInit {
  readonly entityType = input.required<string>();
  readonly groupOrCenterId = input.required<string>();
  readonly calendarId = input.required<string>();
  /** `scope.entityType/groupOrCenterId/calendarId`: set only once the calendar loads, as in the legacy controller. */
  readonly view = signal<{ entityType: string; groupOrCenterId: string; calendarId: string }>({ entityType: '', groupOrCenterId: '', calendarId: '' });
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly min2000 = MIN_2000;
  readonly restrictDate = new Date();
  /** Set in the calendar callback, as in EditMeetingController (empty selects if the calendar fails to load). */
  readonly repeatsOptions = signal<typeof REPEATS_OPTIONS>([]);
  readonly repeatsEveryOptions = signal<(string | number)[]>([]);
  readonly repeatsOnOptions = signal<typeof REPEATS_ON>([]);
  readonly periodValue = signal('');
  formData: any = {};
  startDate: unknown = undefined;
  private calendar: any = {};

  ngOnInit(): void {
    this.api.get([this.entityType(), this.groupOrCenterId(), 'calendars', this.calendarId()], { template: 'true' }).pipe(quiet()).subscribe((data: any) => {
      this.view.set({ entityType: this.entityType(), groupOrCenterId: this.groupOrCenterId(), calendarId: this.calendarId() });
      this.calendar = data;
      const d = new Date(String(data.startDate));
      this.startDate = isNaN(d.getTime()) ? null : d;
      this.repeatsOptions.set(REPEATS_OPTIONS);
      this.repeatsEveryOptions.set([1, 2, 3]);
      this.selectedPeriod(data.frequency?.id);
      this.formData = { repeating: data.repeating, frequency: data.frequency?.id, interval: Math.abs(data.interval) };
      for (const o of this.repeatsEveryOptions()) {
        // eslint-disable-next-line eqeqeq
        if (this.formData.interval == o) {
          this.formData.interval = o;
        }
      }
      for (const o of this.repeatsEveryOptions()) {
        // eslint-disable-next-line eqeqeq
        if (o == data.interval) {
          this.formData.interval = o;
        }
      }
      // eslint-disable-next-line eqeqeq
      if (this.formData.frequency == 2) {
        this.formData.repeatsOnDay = data.repeatsOnDay?.id;
      }
    });
  }

  selectedPeriod(period: unknown): void {
    const p = periodOptions(period);
    if (!p) {
      return;
    }
    this.repeatsEveryOptions.set(p.every);
    this.periodValue.set(p.label);
    // eslint-disable-next-line eqeqeq
    if (period == 2) {
      this.formData.repeatsOnDay = '1';
      this.repeatsOnOptions.set(REPEATS_ON);
    }
  }

  submit(): void {
    const body = this.formData;
    body.startDate = this.fmt.date(this.startDate);
    body.title = this.calendar.title;
    body.locale = this.fmt.locale();
    body.repeating = true;
    body.dateFormat = this.fmt.df();
    body.typeId = '1';
    if (body.interval < 0) {
      body.interval = Math.abs(body.interval);
    }
    this.api.put([this.entityType(), this.groupOrCenterId(), 'calendars', this.calendarId()], body).subscribe({
      next: () => this.nav.go(this.backPath()),
      error: () => undefined,
    });
  }

  private backPath(): string {
    if (this.entityType() === 'groups') return '/viewgroup/' + this.groupOrCenterId();
    if (this.entityType() === 'centers') return '/viewcenter/' + this.groupOrCenterId();
    return '/';
  }
}

/**
 * Route `#/editcalendarbasedonmeetingdates/:entityType/:groupOrCenterId/:calendarId` (S5-R025). Port of
 * editmeeting_based_on_meeting_date.html + EditMeetingBasedOnMeetingDatesController.js: pick one of the next ten
 * meeting dates and a revised date, PUT with `reschedulebasedOnMeetingDates: true`.
 */
@Component({
  selector: 'mifos-edit-meeting-dates',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
        <li [class.ng-hide]="view().entityType !== 'groups'" class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + view().groupOrCenterId">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        <li [class.ng-hide]="view().entityType !== 'centers'" class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + view().groupOrCenterId">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.editmeeting' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <form ngNativeValidate (ngSubmit)="submit()">
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.existingmeetingdates' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="formData.presentMeetingDate" mifosNgOptions id="presentmeetingdateId" [name]="'presentMeetingDate'" [(ngModel)]="formData.presentMeetingDate" class="form-select">
                  @for (d of presentmeetingdates(); track $index) {
                    <option [ngValue]="d">{{ d }}</option>
                  }
                </select>
              </div>
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.revisedmeetingdates' | translate }}</label>
              <div class="col-sm-3">
                <input ng-model="formData.newMeetingDate" id="newmeetingdateId" type="text" name="newmeetingdate" mifosDatePop [(ngModel)]="formData.newMeetingDate" class="form-control" />
              </div>
            </div>
            <div class="offset-md-2">
              <a id="cancel" [class.ng-hide]="view().entityType !== 'groups'" class="btn btn-outline-secondary" [attr.href]="'#/viewgroup/' + view().groupOrCenterId">{{ 'label.button.cancel' | translate }}</a>
              <a [class.ng-hide]="view().entityType === 'groups'" class="btn btn-outline-secondary" [attr.href]="'#/viewcenter/' + view().groupOrCenterId">{{ 'label.button.cancel' | translate }}</a>
              <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_MEETING'">{{ 'label.button.save' | translate }}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class EditMeetingDatesComponent implements OnInit {
  readonly entityType = input.required<string>();
  readonly groupOrCenterId = input.required<string>();
  readonly calendarId = input.required<string>();
  /** `scope.entityType/groupOrCenterId/calendarId`: set only once the calendar loads, as in the legacy controller. */
  readonly view = signal<{ entityType: string; groupOrCenterId: string; calendarId: string }>({ entityType: '', groupOrCenterId: '', calendarId: '' });
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly presentmeetingdates = signal<string[]>([]);
  formData: any = {};

  ngOnInit(): void {
    this.api.get([this.entityType(), this.groupOrCenterId(), 'calendars', this.calendarId()], { template: 'true' }).pipe(quiet()).subscribe((data: any) => {
      this.view.set({ entityType: this.entityType(), groupOrCenterId: this.groupOrCenterId(), calendarId: this.calendarId() });
      this.formData = {};
      this.presentmeetingdates.set((data.nextTenRecurringDates ?? []).map((d: unknown) => this.fmt.date(new Date(String(d))) ?? ''));
    });
  }

  submit(): void {
    const body = this.formData;
    body.reschedulebasedOnMeetingDates = true;
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.presentMeetingDate = this.fmt.date(body.presentMeetingDate);
    body.newMeetingDate = this.fmt.date(body.newMeetingDate);
    this.api.put([this.entityType(), this.groupOrCenterId(), 'calendars', this.calendarId()], body).subscribe({
      next: () => {
        const type = this.entityType();
        this.nav.go(type === 'groups' ? '/viewgroup/' + this.groupOrCenterId() : type === 'centers' ? '/viewcenter/' + this.groupOrCenterId() : '/');
      },
      error: () => undefined,
    });
  }
}

/**
 * Routes `#/groupattendance?groupId=&calendarId=` (S5-R030) and `#/centerattendance?centerId=&calendarId=` (S5-R044).
 * Ports of groupattendance.html/centerattendance.html and their controllers: meeting date (today), attendance per
 * client (first option preselected), POST `/{groups|centers}/:id/meetings`.
 */
@Component({
  selector: 'mifos-attendance',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, FormValidateComponent, HasPermissionDirective, DateFormatPipe],
  template: `
    <div class="content-container">
      @if (isGroup()) {
        <ul class="breadcrumb">
          <li class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + entityId()">{{ entity()?.name }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.heading.attendance' | translate }}</li>
        </ul>
      } @else {
        <ul class="breadcrumb">
          <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
          <li class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + entityId()">{{ entity()?.name }}</a></li>
          <li class="active breadcrumb-item">attendance</li>
        </ul>
      }
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.attendance' | translate }}</h4>
          </div>
          @if (isGroup()) {
            <br />
          }
          <form #f="ngForm" novalidate="" (submit)="$event.preventDefault()">
            <mifos-api-validate />
            @if (!isGroup()) {
              <div class="error" [class.ng-hide]="!errorStatus()">{{ errorStatus() }}</div>
            }
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.meetingdate' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3 row mx-0">
                  @if (isGroup()) {
                    <input ng-model="first.date" type="text" mifosDatePop [name]="'meetingDate'" [(ngModel)]="meetingDate" class="form-control col-auto px-0" />{{ 'label.nextmettingon' | translate }}:{{
                      meeting()?.nextTenRecurringDates?.[0] | dateFormat
                    }}
                  } @else {
                    <input ng-model="first.date" type="text" mifosDatePop id="date" name="date" [(ngModel)]="meetingDate" class="form-control col-auto px-0" required />
                    <span class="col-sm-12">
                      <mifos-form-validate [control]="f.controls['date']" [submitted]="false" />
                    </span>
                    Next Meeting on:{{ meeting()?.nextTenRecurringDates?.[0] | dateFormat }}
                  }
                </div>
                <div class="col-sm-5">
                  <table class="table table-striped" width="100%">
                    <thead>
                      <tr class="graybg">
                        <th>{{ 'label.heading.name' | translate }}</th>
                        <th>{{ 'label.heading.attendance' | translate }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (client of clients(); track client.id) {
                        <tr>
                          <td>
                            {{ client.displayName }}@if (isGroup()) {<span class="required">*</span>}
                          </td>
                          <td>
                            <div>
                              <select [attr.ng-model]="isGroup() ? 'client.attendanceType' : 'tempData[client.id]'" mifosNgOptions [attr.id]="isGroup() ? null : 'attendanceId'" [name]="'a' + client.id" [compareWith]="eq" [(ngModel)]="attendance[client.id]" class="form-select">
                                @for (o of options(); track o.id) {
                                  <option [ngValue]="o.id">{{ o.value }}</option>
                                }
                              </select>
                            </div>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
              <div [class]="isGroup() ? 'offset-md-5' : 'offset-md-2 paddedleft120'">
                <a id="cancel" [attr.href]="(isGroup() ? '#/viewgroup/' : '#/viewcenter/') + (entity()?.id ?? '')" class="btn btn-outline-secondary">{{
                  'label.button.cancel' | translate
                }}</a>
                <button id="save" type="button" class="btn btn-primary" (click)="attendanceUpdate()" [mifosHasPermission]="isGroup() ? 'SAVEORUPDATEATTENDANCE_MEETING' : 'CREATE_MEETING'">
                  {{ 'label.button.save' | translate }}
                </button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class AttendanceComponent implements OnInit {
  /** 'groups' or 'centers'. */
  readonly kind = input.required<string>();
  readonly groupId = input<string | null>(null);
  readonly centerId = input<string | null>(null);
  readonly calendarId = input<string | null>(null);
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly apiErrors = inject(ApiErrorStore);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly isGroup = computed(() => this.kind() === 'groups');
  readonly entityId = computed(() => (this.isGroup() ? this.groupId() : this.centerId()) ?? '');
  readonly entity = signal<any>(null);
  readonly meeting = signal<any>(null);
  readonly clients = signal<any[]>([]);
  readonly options = signal<any[]>([]);
  readonly localError = signal<string | null>(null);
  readonly errorStatus = computed(() => this.localError() ?? this.apiErrors.state().status ?? '');
  attendance: Record<string, unknown> = {};
  meetingDate: unknown = new Date();

  ngOnInit(): void {
    const id = this.entityId();
    const query = this.isGroup() ? { associations: 'all' } : { associations: 'groupMembers,collectionMeetingCalendar' };
    this.api.get([this.kind(), id], query).pipe(quiet()).subscribe((data: any) => {
      this.entity.set(data);
      this.meeting.set(data.collectionMeetingCalendar);
    });
    this.api.get([this.kind(), id, 'meetings', 'template'], { calenderId: this.calendarId() }).pipe(quiet()).subscribe((data: any) => {
      this.clients.set(data.clients ?? []);
      this.options.set(data.attendanceTypeOptions ?? []);
      for (const c of data.clients ?? []) {
        this.attendance[c.id] = data.attendanceTypeOptions?.[0]?.id;
      }
    });
  }

  attendanceUpdate(): void {
    const meetingId = this.meeting()?.id;
    const body: any = {};
    const date = this.fmt.date(this.meetingDate);
    if (!this.isGroup()) {
      body.meetingDate = date;
    }
    body.clientsAttendance = this.clients().map((c) => ({ clientId: c.id, attendanceType: this.attendance[c.id] }));
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.calendarId = meetingId;
    if (this.isGroup()) {
      body.meetingDate = date;
    }
    const query = this.isGroup() ? { calenderId: this.calendarId() } : { calendarId: this.calendarId() };
    this.api.post([this.kind(), this.entityId(), 'meetings'], body, query).subscribe({
      next: () => this.nav.go((this.isGroup() ? '/viewgroup/' : '/viewcenter/') + this.entityId()),
      error: (response: { status?: number }) => {
        if (!this.isGroup()) {
          this.localError.set(!response?.status ? 'Attendance already exist' : '');
        }
      },
    });
  }
}

/**
 * Routes `#/closegroup/:id` (S5-R031) and `#/closecenter/:id` (S5-R041). Ports of closegroup.html/closecenter.html and
 * their controllers: closure date (today), closure reason (first preselected), POST `?command=close`.
 */
@Component({
  selector: 'mifos-close-grouping',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective],
  template: `
    <div class="content-container">
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ (isGroup() ? 'closegroup' : 'closecenter') | translate }}</h4>
          </div>
          @if (isGroup()) {
            <br />
          } @else {
            <hr />
          }
          <form ngNativeValidate (submit)="$event.preventDefault()">
            <mifos-api-validate />
            <fieldset>
              <div [class]="isGroup() ? 'paddedleft' : ''">
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.closuredate' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input ng-model="first.date" id="closureDate" [class]="isGroup() ? 'date-disable form-control col-sm-3' : 'form-control'" type="text" mifosDatePop [attr.name]="'closureDate'" [name]="'closureDate'"
                      [(ngModel)]="closureDate" [minDate]="min2000" [maxDate]="restrictDate" [readonly]="isGroup()" />
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2">{{ (isGroup() ? 'label.input.closurereasons' : 'label.input.closurereason') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <select ng-model="formData.closureReasonId" mifosNgOptions id="closureReasonId" [name]="'closureReasonId'" [compareWith]="eq" [(ngModel)]="formData.closureReasonId"
                      [class]="isGroup() ? 'form-select' : 'form-control col-sm-3'">
                      @for (r of reasons(); track r.id) {
                        <option [ngValue]="r.id">{{ r.name }}</option>
                      }
                    </select>
                  </div>
                </div>
                <br />
                <div class="offset-md-2 paddedleft">
                  <a id="cancel" [attr.href]="(isGroup() ? '#/viewgroup/' : '#/viewcenter/') + (entity()?.id ?? '')" [class]="isGroup() ? 'btn btn-outline-secondary' : 'btn btn-outline-secondary paddedleft'">{{
                    'label.button.cancel' | translate
                  }}</a>
                  <button id="save" type="button" class="btn btn-primary" (click)="close()" [mifosHasPermission]="isGroup() ? 'CLOSE_GROUP' : 'CLOSE_CENTER'">
                    {{ 'label.button.confirm' | translate }}
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CloseGroupingComponent implements OnInit {
  readonly kind = input.required<string>();
  readonly entityId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly min2000 = MIN_2000;
  readonly restrictDate = new Date();
  readonly isGroup = computed(() => this.kind() === 'groups');
  readonly entity = signal<any>(null);
  readonly reasons = signal<any[]>([]);
  formData: any = {};
  closureDate: unknown = new Date();

  ngOnInit(): void {
    const query = this.isGroup() ? { associations: 'all' } : { associations: 'groupMembers,collectionMeetingCalendar' };
    this.api.get([this.kind(), this.entityId()], query).pipe(quiet()).subscribe((data) => this.entity.set(data));
    this.api.get([this.kind(), 'template'], { command: 'close' }).pipe(quiet()).subscribe((data: any) => {
      this.reasons.set(data.closureReasons ?? []);
      if (data.closureReasons?.[0]) {
        this.formData.closureReasonId = data.closureReasons[0].id;
      }
    });
  }

  close(): void {
    const body = this.formData;
    body.closureDate = this.fmt.date(this.closureDate);
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    this.api.post([this.kind(), this.entityId()], body, { command: 'close' }).subscribe({
      next: (data: any) => this.nav.go((this.isGroup() ? '/viewgroup/' : '/viewcenter/') + data.resourceId),
      error: () => undefined,
    });
  }
}

/** Route `#/addrole/:id` (S5-R034). Port of views/groups/addrole.html + AddRoleController.js. */
@Component({
  selector: 'mifos-group-add-role',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, HasPermissionDirective],
  template: `
    <form ngNativeValidate (submit)="$event.preventDefault()">
      <mifos-api-validate />
      <div class="paddedleft">
        <h3>{{ 'label.heading.addrole' | translate }}</h3>
        <div class="row mb-3">
          <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.client' | translate }}<span class="required">*</span></label>
          <div class="col-sm-3">
            <select ng-model="formData.clientId" mifosNgOptions id="clientId" [name]="'clientId'" [compareWith]="eq" [(ngModel)]="formData.clientId" class="form-select">
              @for (c of clients(); track c.id) {
                <option [ngValue]="c.id">{{ c.displayName }}</option>
              }
            </select>
          </div>
        </div>
        <div class="row mb-3">
          <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.role' | translate }}<span class="required">*</span></label>
          <div class="col-sm-3">
            <select ng-model="formData.role" mifosNgOptions id="role" [attr.name]="'role'" [name]="'role'" [compareWith]="eq" [(ngModel)]="formData.role" class="form-select">
              @for (r of roles(); track r.id) {
                <option [ngValue]="r.id">{{ r.name }}</option>
              }
            </select>
          </div>
        </div>
        <br />
        <div class="offset-md-1">
          <a [attr.href]="'#/viewgroup/' + (group()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
          <button type="button" class="btn btn-primary" (click)="addrole()" [mifosHasPermission]="'ASSIGNROLE_GROUP'">{{ 'label.button.add' | translate }}</button>
        </div>
      </div>
      <hr />
    </form>
  `,
})
export class GroupAddRoleComponent implements OnInit {
  readonly groupId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly eq = eq;
  readonly group = signal<any>(null);
  readonly clients = signal<any[]>([]);
  readonly roles = signal<any[]>([]);
  formData: any = {};

  ngOnInit(): void {
    this.api.get(['groups', this.groupId()], { associations: 'all', template: 'true' }).pipe(quiet()).subscribe((data: any) => {
      this.group.set(data);
      this.clients.set(data.clientMembers ?? []);
      this.roles.set(data.availableRoles ?? []);
      this.formData.clientId = data.clientMembers?.[0]?.id;
      this.formData.role = data.availableRoles?.[0]?.id;
    });
  }

  addrole(): void {
    this.api.post(['groups', this.groupId()], this.formData, { command: 'assignRole' }).subscribe({
      next: (data: any) => this.nav.go('/viewgroup/' + data.groupId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/assignstaff/:id/:entityType` (S5-R045). Port of views/groups/assignstaff.html + AssignStaffController.js:
 * staff (first preselected), POST `/groups/:id?command=assignStaff`; the Cancel link always points at the group view.
 */
@Component({
  selector: 'mifos-assign-staff',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule,TranslatePipe, ApiValidateComponent, ChosenDirective, HasPermissionDirective],
  template: `
    <div class="content-container">
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <form ngNativeValidate (submit)="$event.preventDefault()">
            <legend>{{ 'label.heading.assignstaff' | translate }}</legend>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.staff' | translate }}<span class="required">*</span></label>
              <div class="col-sm-3">
                <select ng-model="formData.staffId" mifosNgOptions chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [compareWith]="eq" [(ngModel)]="formData.staffId" class="form-select">
                  @for (s of staffs(); track s.id) {
                    <option [ngValue]="s.id">{{ s.displayName }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="row mb-3">
              <div class="col-sm-3 offset-md-2">
                <a id="cancel" [attr.href]="'#/viewgroup/' + (group()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                <button id="save" type="button" class="btn btn-primary" (click)="assignStaff()" [mifosHasPermission]="'ASSIGNSTAFF_GROUP'">{{ 'label.button.save' | translate }}</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class AssignStaffComponent implements OnInit {
  readonly id = input.required<string>();
  readonly entityType = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly eq = eq;
  readonly group = signal<any>(null);
  readonly staffs = signal<any[]>([]);
  formData: any = {};

  ngOnInit(): void {
    this.api.get(['groups', this.id()], { groupOrCenter: this.entityType(), template: 'true', staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
      this.group.set(data);
      this.staffs.set(data.staffOptions ?? []);
      this.formData.staffId = data.staffOptions?.[0]?.id;
    });
  }

  assignStaff(): void {
    const back = this.entityType() === 'groups' ? '/viewgroup/' : this.entityType() === 'centers' ? '/viewcenter/' : '/undefined';
    this.api.post(['groups', this.id()], this.formData, { command: 'assignStaff' }).subscribe({
      next: (data: any) => this.nav.go(back + data.groupId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/transferclients/:id` (S5-R036). Port of views/groups/transferclients.html + TransferClientsController.js:
 * move members between the available/selected lists, destination group typeahead (same office, 3 characters,
 * current group excluded), its details, "inherit loan officer", POST `?command=transferClients`.
 */
@Component({
  selector: 'mifos-transfer-clients',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, FormsModule,TranslatePipe, ApiValidateComponent, HasPermissionDirective, DateFormatPipe, TypeaheadComponent],
  template: `
    <div class="content-container">
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.transferclientsbetweengroups' | translate }}</h4>
          </div>
          <br />
          <form name="tranferclientsform" novalidate="" (submit)="rcSubmit($event)">
            <div class="">
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.clients' | translate }}</label>
                <div class="col-sm-3 col-md-3 row mx-0">
                  <label class="col-form-label text-sm-end col-sm-12 center">{{ 'label.input.availableclients' | translate }}</label>
                  <select ng-model="availableClients" multiple #avail class="form-select clear col-auto px-0" (change)="availableClients = selectedValues(avail)">
                    @for (member of allMembers(); track member.id) {
                      <option [value]="member.id">{{ member.accountNo }} | {{ member.displayName }}</option>
                    }
                  </select>
                </div>
                <div class="col-sm-1 col-md-1 paddedtop25px">
                  <button type="button" class="btn btn-primary" (click)="addClient()"><i class="fa fa-angle-double-right"></i></button>
                  <button type="button" class="btn btn-primary" (click)="removeClient()"><i class="fa fa-angle-double-left"></i></button>
                </div>
                <div class="col-sm-3 col-md-3 row mx-0">
                  <label class="col-form-label text-sm-end col-sm-12 center">{{ 'label.input.selectedclients' | translate }}</label>
                  <select ng-model="selectedClients" multiple #sel class="form-select clear col-auto px-0" (change)="selectedClients = selectedValues(sel)">
                    @for (member of selectedMembers(); track member.id) {
                      <option [value]="member.id">{{ member.accountNo }} | {{ member.displayName }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.inheritgrouploanofficer' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.inheritDestinationGroupLoanOfficer" type="checkbox" [name]="'inherit'" [(ngModel)]="formData.inheritDestinationGroupLoanOfficer" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.destinationgroup' | translate }}<span class="required">*</span></label>
                <div class="col-md-3">
                  <mifos-typeahead inputClass="form-control" labelKey="name" [minLength]="3" [required]="true" [source]="groups"
                    (valueChange)="destinationGroup.set($event)" (selectItem)="viewgroup($event)" />
                </div>
              </div>
              <div [class.ng-hide]="!destinationGroup()">
                @if (view() === 1) {
                  <table>
                    <tbody><tr>
                      <td>
                        <h3>{{ 'label.heading.destinationgroupdetails' | translate }}</h3>
                      </td>
                    </tr>
                    <tr>
                      <td>{{ 'label.heading.name' | translate }}</td>
                      <td>{{ groupdata()?.name }}</td>
                    </tr>
                    <tr>
                      <td>{{ 'label.heading.id' | translate }}</td>
                      <td>{{ groupdata()?.id }}</td>
                    </tr>
                    <tr>
                      <td>{{ 'label.heading.activationdate' | translate }}</td>
                      <td valign="top">{{ groupdata()?.activationDate | dateFormat }}</td>
                    </tr>
                    <tr>
                      <td>{{ 'label.heading.staff' | translate }}</td>
                      <td>{{ groupdata()?.staffName }}</td>
                    </tr>
                    <tr>
                      <td>{{ 'label.heading.externalid' | translate }}</td>
                      <td>{{ groupdata()?.externalId }}</td>
                    </tr></tbody>
                  </table>
                }
              </div>
              <br />
              <div class="offset-md-3">
                <a id="cancel" [attr.href]="'#/viewgroup/' + groupId()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'TRANSFERCLIENTS_GROUP'">{{ 'label.button.save' | translate }}</button>
              </div>
            </div>
            <hr />
          </form>
        </div>
      </div>
    </div>
  `,
})
export class TransferClientsComponent implements OnInit {
  readonly groupId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly allMembers = signal<any[]>([]);
  readonly selectedMembers = signal<any[]>([]);
  readonly destinationGroup = signal<any>('');
  readonly groupdata = signal<any>(null);
  readonly view = signal<number | undefined>(undefined);
  formData: any = {};
  availableClients: string[] = [];
  selectedClients: string[] = [];
  private data: any = {};

  readonly groups = (value: string): Promise<unknown[]> =>
    firstValueFrom(this.api.get<any[]>(['groups'], { name: value, orderBy: 'name', officeId: this.data.officeId, sortOrder: 'ASC' })).then((list) =>
      // eslint-disable-next-line eqeqeq
      (list ?? []).filter((g) => !(g.id == this.groupId())),
    );

  ngOnInit(): void {
    this.api.get(['groups', this.groupId()], { associations: 'clientMembers' }).pipe(quiet()).subscribe((data: any) => {
      this.data = data;
      this.allMembers.set(data.clientMembers ?? []);
    });
  }

  selectedValues(select: HTMLSelectElement): string[] {
    return Array.from(select.selectedOptions).map((o) => o.value);
  }

  /** Same matching as the original (`member.id == this.availableClients`), which only matches a single selection. */
  addClient(): void {
    for (let i = 0; i < this.availableClients.length; i++) {
      const members = [...this.allMembers()];
      for (let j = 0; j < members.length; j++) {
        // eslint-disable-next-line eqeqeq
        if (members[j].id == (this.availableClients as unknown as string)) {
          this.selectedMembers.update((list) => [...list, { id: members[j].id, displayName: members[j].displayName, accountNo: members[j].accountNo }]);
          members.splice(j, 1);
          this.allMembers.set(members);
        }
      }
    }
  }

  removeClient(): void {
    for (let i = 0; i < this.selectedClients.length; i++) {
      const members = [...this.selectedMembers()];
      for (let j = 0; j < members.length; j++) {
        // eslint-disable-next-line eqeqeq
        if (members[j].id == (this.selectedClients as unknown as string)) {
          this.allMembers.update((list) => [...list, { id: members[j].id, displayName: members[j].displayName, accountNo: members[j].accountNo }]);
          members.splice(j, 1);
          this.selectedMembers.set(members);
        }
      }
    }
  }

  viewgroup(group: any): void {
    this.api.get(['groups', group.id]).pipe(quiet()).subscribe((data) => this.groupdata.set(data));
    this.view.set(1);
  }

  /** rc-submit: the destination group is required. */
  rcSubmit(event: Event): void {
    event.preventDefault();
    if (!this.destinationGroup()) {
      return;
    }
    const body = this.formData;
    body.locale = this.fmt.locale();
    body.clients = this.selectedMembers().map((m) => ({ id: m.id }));
    body.destinationGroupId = this.destinationGroup()?.id;
    body.inheritDestinationGroupLoanOfficer = body.inheritDestinationGroupLoanOfficer || false;
    this.api.post(['groups', this.groupId()], body, { command: 'transferClients' }).subscribe({
      next: (data: any) => this.nav.go('/viewgroup/' + data.resourceId),
      error: () => undefined,
    });
  }
}
