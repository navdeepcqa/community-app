import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { forkJoin } from 'rxjs';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { NumberFormatDirective } from '../number-format.directive';
import { cleanBody, useLegacyFormat } from '../org-shared';
import { SettingsApi } from '../settings/settings.api';
import { CashMgmtApi, Cashier } from './cashmgmt.api';
import { objectMatches } from './tellers.component';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/** ViewCashiersForTellerController.compare: every own property of x equals y (so equal dates show once). */
export function sameDate(x: unknown, y: unknown): boolean {
  if (!x || typeof x !== 'object') {
    return true;
  }
  return Object.keys(x).every((k) => (x as Record<string, unknown>)[k] === (y as Record<string, unknown> | undefined)?.[k]);
}

/** Route `#/tellers/:tellerId/cashiers` (S2-R020). Port of cashiersForTeller.html + ViewCashiersForTellerController.js. */
@Component({
  selector: 'mifos-cashier-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, NgbTooltip, HasPermissionDirective, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    @let data = cashiersForTeller();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.cashiers' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          {{ 'label.heading.cashmgmt.officeName' | translate }} : {{ data?.officeName }} |
          {{ 'label.heading.cashmgmt.tellerName' | translate }} : {{ data?.tellerName }}
          <div class="row">
            <div class="col-sm-6">
              <input
                [ngModel]="filterText()"
                (ngModelChange)="filterText.set($event)"
                type="text"
                class="form-control span marginbottom0px"
                [attr.placeholder]="'label.input.filterbynameexternalid' | translate"
                [attr.aria-label]="'label.input.filterbynameexternalid' | translate"
              />
            </div>
            <div class="col-sm-6">
              <a
                [attr.href]="'#/tellers/' + (data?.tellerId ?? '') + '/createCashierForTeller'"
                class="btn btn-primary float-end"
                [mifosHasPermission]="'CREATE_CASHIERS_FOR_TELLER'"
                ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createcashier' | translate }}</a
              >
            </div>
          </div>
        </div>
        <div class="">
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.cashmgmt.tellerCashiers.period' | translate }}</th>
                <th>{{ 'label.heading.cashmgmt.tellerCashiers.cashierName' | translate }}</th>
                <th>{{ 'label.heading.cashmgmt.tellerCashiers.fullDayOrTime' | translate }}</th>
                <th colspan="3">{{ 'label.heading.cashmgmt.tellerCashiers.actions' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (cashier of rows(); track cashier.id) {
                <tr class="pointer-main">
                  <td class="pointer" (click)="transactions(data.tellerId, cashier.id)">
                    @if (same(cashier.startDate, cashier.endDate)) {
                      <div>{{ cashier.startDate | dateFormat }}</div>
                    } @else {
                      <div>{{ cashier.startDate | dateFormat }} - {{ cashier.endDate | dateFormat }}</div>
                    }
                  </td>
                  <td class="pointer" (click)="transactions(data.tellerId, cashier.id)">{{ cashier.staffName }}</td>
                  <td class="pointer" (click)="transactions(data.tellerId, cashier.id)">
                    @if (cashier.isFullDay === true) {
                      <div>{{ 'label.cashmgmt.cashier.isFullDay' | translate }}</div>
                    }
                    @if (cashier.isFullDay === false) {
                      <div>{{ cashier.startTime }} - {{ cashier.endTime }}</div>
                    }
                  </td>
                  <td class="pointer">
                    <button
                      id="transaction"
                      [ngbTooltip]="'label.button.viewtransaction' | translate"
                      class="btn btn-info"
                      [mifosHasPermission]="'ALLOCATECASHIER_TELLER'"
                      (click)="transactions(data.tellerId, cashier.id)"
                      [attr.aria-label]="'label.button.viewtransaction' | translate"
                    >
                      <i class="fa fa-list-ol fa-small"></i>
                    </button>
                    <button
                      id="allocate"
                      [ngbTooltip]="'label.button.allocatecash' | translate"
                      class="btn btn-success"
                      [mifosHasPermission]="'ALLOCATECASHIER_TELLER'"
                      (click)="go(data.tellerId, cashier.id, '/actions/allocate/')"
                    >
                      <i class="fa fa-level-down fa-small"></i>{{ 'label.button.cashier.allocatefunds' | translate }}
                    </button>
                    <button
                      id="settle"
                      [ngbTooltip]="'label.button.settlecash' | translate"
                      class="btn btn-warning"
                      [mifosHasPermission]="'SETTLECASHIER_TELLER'"
                      (click)="go(data.tellerId, cashier.id, '/actions/settle/')"
                    >
                      <i class="fa fa-level-up fa-small"></i>{{ 'label.button.cashier.settlefunds' | translate }}
                    </button>
                    <button
                      id="view"
                      [ngbTooltip]="'label.button.view' | translate"
                      class="btn btn-info"
                      (click)="go(data.tellerId, cashier.id, '')"
                      [attr.aria-label]="'label.button.view' | translate"
                    >
                      <i class="fa fa-eye"></i>
                    </button>
                    <button
                      id="delete"
                      [ngbTooltip]="'label.button.delete' | translate"
                      class="btn btn-danger"
                      [mifosHasPermission]="'DELETECASHIER_TELLER'"
                      (click)="remove(data.tellerId, cashier.id)"
                      [attr.aria-label]="'label.button.delete' | translate"
                    >
                      <i class="fa fa-trash-o"></i>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class CashierListComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  private readonly api = inject(CashMgmtApi);
  private readonly settings = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly cashiersForTeller = signal<any>(null);
  readonly filterText = signal('');
  private currencyCode = '';
  readonly same = sameDate;
  readonly rows = computed<Cashier[]>(() =>
    ((this.cashiersForTeller()?.cashiers ?? []) as Cashier[]).filter((c) => objectMatches(c, this.filterText())),
  );

  ngOnInit(): void {
    this.api.cashiers(this.tellerId()!).subscribe((d) => this.cashiersForTeller.set(d));
    this.settings.currenciesSelected().subscribe((d) => (this.currencyCode = d.selectedCurrencyOptions[0]?.code ?? ''));
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  transactions(tellerId: number, cashierId: number): void {
    this.bridge.navigate('/tellers/' + tellerId + '/cashiers/' + cashierId + '/txns/' + this.currencyCode);
  }

  go(tellerId: number, cashierId: number, suffix: string): void {
    this.bridge.navigate('/tellers/' + tellerId + '/cashiers/' + cashierId + suffix);
  }

  remove(tellerId: number, cashierId: number): void {
    this.api.deleteCashier(tellerId, cashierId).subscribe({
      next: () => this.bridge.navigate('/tellers/' + tellerId + '/cashiers/'),
      error: () => undefined,
    });
  }
}

/** Route `#/tellers/:tellerId/cashiers/:cashierId` (S2-R021). Port of viewCashiersForTeller.html + ViewCashierController.js. */
@Component({
  selector: 'mifos-cashier-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective, DateFormatPipe],
  template: `
    @let cashier = data();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item">
          <a [attr.href]="'#/tellers/' + (cashier?.tellerId ?? '') + '/cashiers'">{{ 'label.heading.cashmgmt.cashierName' | translate }}</a>
        </li>
        <li class="active breadcrumb-item">{{ cashier?.staffName }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.cashmgmt.cashierName' | translate }} : {{ cashier?.staffName }}</h4>
            <div class="float-end">
              <div class="btn-group">
                <a
                  [attr.href]="'#/tellers/' + (cashier?.tellerId ?? '') + '/editcashier/' + (cashier?.id ?? '')"
                  class="btn btn-primary"
                  [mifosHasPermission]="'UPDATE_CASHIER'"
                  ><i class="fa fa-edit "></i>
                  {{ 'label.button.edit' | translate }}</a
                >
              </div>
            </div>
          </div>
          <br />
          <table class="table-bordered table view-table" style="width: 350px">
            <tbody>
<tr>
              <td>{{ 'label.heading.cashmgmt.tellerName' | translate }}</td>
              <td>{{ cashier?.tellerName }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.description' | translate }}</td>
              <td>{{ cashier?.description }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.startDate' | translate }}</td>
              <td>{{ cashier?.startDate | dateFormat }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.endDate' | translate }}</td>
              <td>{{ cashier?.endDate | dateFormat }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.cashier.fullDay' | translate }}</td>
              <td>{{ cashier?.isFullDay }}</td>
            </tr>
            <tr [class.ng-hide]="cashier?.isFullDay">
              <td>{{ 'label.input.teller.cashier.startTime' | translate }}</td>
              <td>{{ cashier?.startTime }}</td>
            </tr>
            <tr [class.ng-hide]="cashier?.isFullDay">
              <td>{{ 'label.input.teller.cashier.endTime' | translate }}</td>
              <td>{{ cashier?.endTime }}</td>
            </tr>
</tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class CashierViewComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  readonly cashierId = input<string | number | null>(null);
  private readonly api = inject(CashMgmtApi);
  readonly data = signal<Cashier | null>(null);

  ngOnInit(): void {
    this.api.cashier(this.tellerId()!, this.cashierId()!).subscribe((d) => this.data.set(d));
  }
}

/**
 * Routes `#/tellers/:tellerId/createCashierForTeller` (S2-R025) and `#/tellers/:tellerId/editcashier/:id` (S2-R027).
 * Port of createCashier.html, editcashier.html, CreateCashierForTellerController.js and EditCashierController.js.
 */
@Component({
  selector: 'mifos-cashier-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, 
    ReactiveFormsModule,
    TranslatePipe,
    ApiValidateComponent,
    ChosenDirective,
    DatePopDirective,
    FormValidateComponent,
    HasPermissionDirective, ...LEGACY_SELECT
  ],
  template: `
    @let t = template();
    <div [class]="isEdit() ? 'col-md-12' : 'content-container'">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        @if (isEdit()) {
          <li class="breadcrumb-item"><a [attr.href]="'#/tellers/' + (cashier()?.tellerId ?? '') + '/cashiers'">{{ cashier()?.tellerName }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.anchor.editcashier' | translate }}</li>
        } @else {
          <li class="breadcrumb-item">{{ t?.officeName }}</li>
          <li class="breadcrumb-item"><a [attr.href]="'#/tellers/' + tellerId() + '/cashiers'">{{ t?.tellerName }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.anchor.createCashier' | translate }}</li>
        }
      </ul>
      <div class="card">
        <div class="content">
          <form [attr.name]="isEdit() ? 'editcashierform' : 'createcashierform'" novalidate="" [formGroup]="form" (ngSubmit)="submit()">
            <mifos-api-validate />
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="office">{{ 'label.input.office' | translate }}</label>
              <div class="col-sm-3">
                <input id="office" type="text" [value]="(isEdit() ? t?.officeName : t?.officeName) ?? ''" class="form-control" disabled />
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="teller">{{ 'label.input.teller.name' | translate }}</label>
              <div class="col-sm-3">
                <input id="teller" type="text" [value]="(isEdit() ? cashier()?.tellerName : t?.tellerName) ?? ''" class="form-control" disabled />
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="staffId"
                >{{ 'label.heading.cashmgmt.tellerCashiers.cashierName' | translate }}@if (!isEdit()) {<span class="required">*</span>}</label
              >
              <div class="col-sm-3">
                <select ng-model="formData.staffId" id="staffId" name="staffId" formControlName="staffId" class="form-select" chosen="t?.staffOptions ?? []" [mifosChosen]="t?.staffOptions ?? []">
                  @if (isEdit()) {
                    <option [ngValue]="null">{{ 'label.menu.selectloanofficer' | translate }}</option>
                  } @else if (form.controls.staffId.value === null) {
                    <option [ngValue]="null"></option>
                  }
                  @for (staff of t?.staffOptions ?? []; track staff.id) {
                    <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                  }
                </select>
              </div>
              @if (!isEdit()) {
                <div class="col-sm-2">
                  <mifos-form-validate [control]="form.controls.staffId" [submitted]="attempted()" />
                </div>
              }
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="description">{{ 'label.heading.cashmgmt.tellerCashiers.description' | translate }}</label>
              <div class="col-sm-3">
                <input ng-model="formData.description" id="description" type="text" formControlName="description" class="form-control" />
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="startDate"
                >{{ 'label.input.teller.cashier.startDate' | translate }}<span class="required">*</span></label
              >
              <div class="col-sm-3">
                <input id="startDate" name="startDate" type="text" mifosDatePop formControlName="startDate" class="form-control" [maxDate]="today" />
              </div>
              @if (!isEdit()) {
                <div class="col-sm-2">
                  <mifos-form-validate [control]="form.controls.startDate" [submitted]="attempted()" />
                </div>
              }
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="endDate">
                {{ 'label.input.teller.cashier.endDate' | translate }}<span class="required">*</span></label
              >
              <div class="col-sm-3">
                <input ng-model="formData.endDate" id="endDate" name="endDate" type="text" mifosDatePop formControlName="endDate" class="form-control" />
              </div>
              @if (!isEdit()) {
                <div class="col-sm-2">
                  <mifos-form-validate [control]="form.controls.endDate" [submitted]="attempted()" />
                </div>
              }
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="fullDayCheckbox">{{ 'label.input.teller.cashier.fullDay' | translate }}</label>
              <div class="form-check form-check-inline px-0">
                <input ng-model="formData.isFullDay" id="fullDayCheckbox" type="checkbox" formControlName="isFullDay" />
              </div>
            </div>
            <div [class.ng-hide]="form.controls.isFullDay.value !== false">
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="hourStartTime">{{ 'label.input.teller.cashier.startTime' | translate }}</label>
                <table class="px-0">
                  <tbody>
<tr>
                    <td><input ng-model="formData.hourStartTime" id="hourStartTime" type="number" class="input-smaller" min="00" max="23" placeholder="HH" formControlName="hourStartTime" /></td>
                    <td><span>:</span></td>
                    <td><input ng-model="formData.minStartTime" id="minStartTime" type="number" class="input-smaller" min="00" max="59" placeholder="mm" formControlName="minStartTime" aria-label="mm" /></td>
                  </tr>
</tbody>
                </table>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="hourEndTime">{{ 'label.input.teller.cashier.endTime' | translate }}</label>
                <table class="px-0">
                  <tbody>
<tr>
                    <td><input ng-model="formData.hourEndTime" id="hourEndTime" type="number" class="input-smaller" min="0" max="24" placeholder="HH" formControlName="hourEndTime" /></td>
                    <td>:</td>
                    <td><input ng-model="formData.minEndTime" id="minEndTime" type="number" class="input-smaller" min="0" max="60" placeholder="mm" formControlName="minEndTime" aria-label="mm" /></td>
                  </tr>
</tbody>
                </table>
              </div>
            </div>
            <div class="row mb-3">
              <div class="offset-md-3">
                <a id="cancel" [attr.href]="'#/tellers/' + ((isEdit() ? cashier()?.tellerId : t?.tellerId) ?? '') + '/cashiers'">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'UPDATECASHIERALLOCATION_TELLER'">
                  {{ 'label.button.save' | translate }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CashierEditComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  readonly cashierId = input<string | number | null>(null);
  private readonly api = inject(CashMgmtApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  readonly today = new Date();
  readonly attempted = signal(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly template = signal<any>(null);
  readonly cashier = signal<Cashier | null>(null);
  readonly isEdit = computed(() => this.cashierId() !== null && this.cashierId() !== undefined && this.cashierId() !== '');

  readonly form = new FormGroup({
    staffId: new FormControl<number | null>(null),
    description: new FormControl<string | null>(null),
    startDate: new FormControl<Date | string | null>(null),
    endDate: new FormControl<Date | string | null>(null),
    isFullDay: new FormControl<boolean | null>(null),
    hourStartTime: new FormControl<number | null>(null),
    minStartTime: new FormControl<number | null>(null),
    hourEndTime: new FormControl<number | null>(null),
    minEndTime: new FormControl<number | null>(null),
  });

  ngOnInit(): void {
    if (this.isEdit()) {
      // Same request order as EditCashierController (cashier, then template), but the form is filled once both are
      // in, so the Chosen widget always draws the saved staff (it could redraw before the options arrived).
      forkJoin([this.api.cashier(this.tellerId()!, this.cashierId()!), this.api.cashierTemplate(this.tellerId()!)]).subscribe(([c, t]) => {
        this.template.set(t);
        this.cashier.set(c);
        const patch: Record<string, unknown> = {
          description: c.description ?? null,
          startDate: this.fmt.editDate(c.startDate),
          endDate: this.fmt.editDate(c.endDate),
          staffId: c.staffId ?? null,
          isFullDay: c.isFullDay ?? null,
        };
        if (!c.isFullDay && c.startTime && c.endTime) {
          const s = c.startTime.split(':');
          const e = c.endTime.split(':');
          Object.assign(patch, { hourStartTime: Number(s[0]), minStartTime: Number(s[1]), hourEndTime: Number(e[0]), minEndTime: Number(e[1]) });
        }
        setTimeout(() => this.form.patchValue(patch));
      });
      this.form.controls.staffId.disable();
    } else {
      this.api.cashierTemplate(this.tellerId()!).subscribe((d) => this.template.set(d));
      this.form.controls.isFullDay.setValue(true);
      this.form.controls.staffId.setValidators(Validators.required);
      this.form.controls.startDate.setValidators(Validators.required);
      this.form.controls.endDate.setValidators(Validators.required);
    }
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    const body = cleanBody({
      isFullDay: v.isFullDay,
      staffId: v.staffId,
      description: v.description,
      hourStartTime: v.hourStartTime,
      minStartTime: v.minStartTime,
      hourEndTime: v.hourEndTime,
      minEndTime: v.minEndTime,
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
      startDate: this.fmt.date(v.startDate),
      endDate: this.fmt.date(v.endDate),
    });
    if (this.isEdit()) {
      this.api.updateCashier(this.tellerId()!, this.cashierId()!, body).subscribe({
        next: () => this.bridge.navigate('/tellers/' + this.cashier()?.tellerId + '/cashiers'),
        error: () => undefined,
      });
    } else {
      this.api.createCashier(this.tellerId()!, body).subscribe({
        next: () => this.bridge.navigate('tellers/' + this.tellerId() + '/cashiers'),
        error: () => undefined,
      });
    }
  }
}

/** Route `#/tellers/:tellerId/cashiers/:cashierId/txns/:currencyCode` (S2-R022). Port of cashierTransactions.html. */
@Component({
  selector: 'mifos-cashier-transactions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, HasPermissionDirective, PaginationComponent, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    @let s = summary();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.cashiertransactions' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="">
            <table class="table table-striped table-sm">
              <tbody>
<tr class="col-14">
                <td class="col-md-5">
                  {{ 'label.heading.cashmgmt.officeName' | translate }} : {{ s?.officeName }} |
                  {{ 'label.heading.cashmgmt.tellerName' | translate }} : {{ s?.tellerName }} |
                  {{ 'label.heading.cashmgmt.cashierName' | translate }} : {{ s?.cashierName }}
                </td>
                <td class="col-md-2">
                  <select ng-model="formData.currencyCode" id="currencyCode" name="currency" [(ngModel)]="currencyCode" class="form-select" required [attr.aria-label]="'label.selectcurrency' | translate">
                    <option [ngValue]="null"> {{ 'label.selectcurrency' | translate }} </option>
                    @for (c of currencyOptions(); track c.code) {
                      <option [ngValue]="c.code">{{ c.name + ' (' + c['displaySymbol'] + ')' }}</option>
                    }
                  </select>
                </td>
                <td>
                  <a (click)="routeToTxn()" class="btn btn-primary">{{ 'label.button.cashier.showtxn' | translate }} </a>
                </td>
                <td>
                  <span class="h4">{{ 'label.heading.cashmgmt.cashier.netAmount' | translate }}: {{ num(s?.netCash) }}</span>
                </td>
                <td>
                  <button id="allocate" type="submit" class="btn btn-success float-end" [mifosHasPermission]="'ALLOCATECASHIER_TELLER'" (click)="route('allocate')">
                    <i class="fa fa-level-down "></i>{{ 'label.button.cashier.allocatefunds' | translate }}
                  </button>
                  <button id="settle" type="submit" class="btn btn-warning float-end" [mifosHasPermission]="'SETTLECASHFROMCASHIER_TELLER'" (click)="route('settle')">
                    <i class="fa fa-level-up "></i>{{ 'label.button.cashier.settlefunds' | translate }}
                  </button>
                </td>
              </tr>
</tbody>
            </table>
          </div>
          <div class="clear"></div>
          <div>
            <input
              [ngModel]="filterText()"
              (ngModelChange)="filterText.set($event)"
              type="text"
              class="form-control span marginbottom0px"
              [attr.placeholder]="'label.input.filterbynameexternalid' | translate"
              [attr.aria-label]="'label.input.filterbynameexternalid' | translate"
            />
            <table class="table table-striped table-hover">
              <thead>
                <tr class="graybg">
                  <th align="center">{{ 'label.date' | translate }}</th>
                  <th align="center">{{ 'label.heading.transactions' | translate }}</th>
                  <th align="center">{{ 'label.heading.cashmgmt.cashier.txnAmountAlloc' | translate }}: {{ num(s?.sumCashAllocation) }}</th>
                  <th align="center">{{ 'label.heading.cashmgmt.cashier.txnAmountCashIn' | translate }}: {{ num(s?.sumInwardCash) }}</th>
                  <th align="center">{{ 'label.heading.cashmgmt.cashier.txnAmountCashOut' | translate }}: {{ num(s?.sumOutwardCash) }}</th>
                  <th align="center">{{ 'label.heading.cashmgmt.cashier.txnAmountSettle' | translate }}: {{ num(s?.sumCashSettlement) }}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (txn of rows(); track $index) {
                  <tr>
                    <td>{{ txn.txnDate | dateFormat }}</td>
                    <td>{{ txn.txnType?.value }}</td>
                    <td>@if (txn.txnType?.value === 'Allocate Cash') {<span>{{ num(txn.txnAmount) }}</span>}</td>
                    <td>@if (txn.txnType?.value === 'Cash In') {<span>{{ num(txn.txnAmount) }}</span>}</td>
                    <td>@if (txn.txnType?.value === 'Cash Out') {<span>{{ num(txn.txnAmount) }}</span>}</td>
                    <td>@if (txn.txnType?.value === 'Settle Cash') {<span>{{ num(txn.txnAmount) }}</span>}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="getResultsPage($event)" />
    </div>
  `,
})
export class CashierTransactionsComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  readonly cashierId = input<string | number | null>(null);
  readonly currency = input<string | null>(null);
  private readonly api = inject(CashMgmtApi);
  private readonly settings = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  readonly perPage = 15;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly summary = signal<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly txns = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly filterText = signal('');
  readonly currencyOptions = signal<{ code: string; name: string; [k: string]: unknown }[]>([]);
  currencyCode: string | null = null;
  readonly rows = computed(() => this.txns().filter((t) => objectMatches(t, this.filterText())));

  ngOnInit(): void {
    this.settings.currenciesSelected().subscribe((d) => {
      this.currencyOptions.set(d.selectedCurrencyOptions);
      this.currencyCode = this.currency();
    });
    this.getResultsPage(1);
  }

  /** The AngularJS `number` filter (locale grouping, 3 decimals max) through the legacy `$filter`. */
  num(v: unknown): string {
    if (v === null || v === undefined || v === '') {
      return '';
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const $filter = this.bridge.get<any>('$filter');
    return $filter ? $filter('number')(v) : Number(v).toLocaleString('en-US', { maximumFractionDigits: 3 });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    this.api
      .summaryAndTransactions(this.tellerId()!, this.cashierId()!, {
        currencyCode: this.currency() ?? '',
        offset: (pageNumber - 1) * this.perPage,
        limit: this.perPage,
      })
      .subscribe((data) => {
        this.summary.set(data);
        this.total.set(data.cashierTransactions?.totalFilteredRecords ?? 0);
        this.txns.set(data.cashierTransactions?.pageItems ?? []);
      });
  }

  route(action: 'allocate' | 'settle'): void {
    this.bridge.navigate('tellers/' + this.tellerId() + '/cashiers/' + this.cashierId() + '/actions/' + action);
  }

  routeToTxn(): void {
    this.bridge.reloadRoute();
    this.bridge.navigate('/tellers/' + this.tellerId() + '/cashiers/' + this.cashierId() + '/txns/' + this.currencyCode);
  }
}

/**
 * Routes `…/actions/:action` (S2-R023) and `…/settle` (S2-R024). Port of cashierFundsAllocationSettlement.html +
 * CashierFundsAllocationSettlementController.js (the `/settle` route has no `action`, so no submit button shows).
 */
@Component({
  selector: 'mifos-cashier-funds',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, ReactiveFormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective, DateFormatPipe, NumberFormatDirective, ...LEGACY_SELECT],
  template: `
    @let t = template();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/tellers/' + tellerId() + '/cashiers'">{{ t?.tellerName }}</a></li>
        <li [class.ng-hide]="action() !== 'allocate'" class="active breadcrumb-item">{{ 'label.anchor.cashier.allocatefunds' | translate }}</li>
        <li [class.ng-hide]="action() !== 'settle'" class="active breadcrumb-item">{{ 'label.anchor.cashier.settlefunds' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form name="cashiertxnform" novalidate="" [formGroup]="form">
            <mifos-api-validate />
            <table class="table">
              <tbody>
<tr>
                <td>{{ 'label.input.office' | translate }} </td>
                <td>{{ t?.officeName }}</td>
                <td>{{ 'label.input.teller.name' | translate }}</td>
                <td>{{ t?.tellerName }}</td>
              </tr>
              <tr>
                <td>{{ 'label.input.cashiername' | translate }}</td>
                <td>{{ t?.cashierName }}</td>
                <td>{{ 'label.input.cashierallocationdetails' | translate }}</td>
                <td>{{ t?.startDate | dateFormat }} - {{ t?.endDate | dateFormat }} ( )</td>
              </tr>
              <tr>
                <td>{{ 'label.input.teller.cashiertxn.txnDate' | translate }}<span class="required">*</span></td>
                <td>
                  <div class="col-sm-8">
                    <input ng-model="formData.txnDate" id="txnDate" type="text" mifosDatePop formControlName="txnDate" class="form-control" [attr.aria-label]="'label.input.teller.cashiertxn.txnDate' | translate" />
                  </div>
                </td>
                <td>{{ 'label.input.currency' | translate }}<span class="required">*</span></td>
                <td>
                  <div class="col-sm-2">
                    <select ng-model="formData.currencyCode" id="currencyCode" formControlName="currencyCode" class="form-select" style="width: 250px;" [attr.aria-label]="'label.input.currency' | translate">
                      @for (c of t?.currencyOptions ?? []; track c.code) {
                        <option [ngValue]="c.code">{{ c.name }}</option>
                      }
                    </select>
                  </div>
                </td>
              </tr>
              <tr>
                <td>{{ 'label.input.teller.cashiertxn.txnAmount' | translate }}<span class="required">*</span></td>
                <td>
                  <div class="col-sm-8">
                    <input ng-model="formData.txnAmount" id="txnAmount" type="text" name="txnAmount" mifosNumberFormat formControlName="txnAmount" class="form-control" required [attr.aria-label]="'label.input.teller.cashiertxn.txnAmount' | translate" />
                  </div>
                </td>
                <td>{{ 'label.input.teller.cashiertxn.txnNote' | translate }}<span class="required">*</span></td>
                <td>
                  <div class="col-sm-8">
                    <input ng-model="formData.txnNote" id="txnNote" type="text" formControlName="txnNote" class="form-control" [attr.aria-label]="'label.input.teller.cashiertxn.txnNote' | translate" />
                  </div>
                </td>
              </tr>
              <tr>
                <td colspan="4">
                  <div class="offset-md-3">
                    <a id="cancel" [attr.href]="'#/tellers/' + tellerId() + '/cashiers'">
                      <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                    </a>
                    <button id="allocate" type="submit" class="btn btn-success" [mifosHasPermission]="'ALLOCATECASHIER_TELLER'" (click)="run('allocate')" [class.ng-hide]="action() !== 'allocate'">
                      <i class="fa fa-level-down "></i>{{ 'label.button.cashier.allocatefunds' | translate }}
                    </button>
                    <button id="settle" type="submit" class="btn btn-warning" [mifosHasPermission]="'SETTLECASHFROMCASHIER_TELLER'" (click)="run('settle')" [class.ng-hide]="action() !== 'settle'">
                      <i class="fa fa-level-up "></i>{{ 'label.button.cashier.settlefunds' | translate }}
                    </button>
                  </div>
                </td>
              </tr>
</tbody>
            </table>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CashierFundsComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  readonly cashierId = input<string | number | null>(null);
  readonly action = input<string | null>(null);
  private readonly api = inject(CashMgmtApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly template = signal<any>(null);

  readonly form = new FormGroup({
    txnDate: new FormControl<Date | string | null>(new Date()),
    currencyCode: new FormControl<string | null>(null),
    txnAmount: new FormControl<string | null>(null, Validators.required),
    txnNote: new FormControl<string | null>(null),
  });

  ngOnInit(): void {
    this.api.txnTemplate(this.tellerId()!, this.cashierId()!).subscribe((d) => {
      this.template.set(d);
      this.form.controls.currencyCode.setValue(d.currencyOptions?.[0]?.code ?? null);
    });
  }

  /** `data-ng-click` on the submit buttons runs regardless of rc-submit validity, like the original. */
  run(kind: 'allocate' | 'settle'): void {
    const v = this.form.getRawValue();
    const body = cleanBody({
      txnDate: this.fmt.date(v.txnDate),
      currencyCode: v.currencyCode,
      txnAmount: v.txnAmount,
      txnNote: v.txnNote,
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
    });
    const call = kind === 'allocate' ? this.api.allocate(this.tellerId()!, this.cashierId()!, body) : this.api.settle(this.tellerId()!, this.cashierId()!, body);
    call.subscribe({
      next: () => this.bridge.navigate('tellers/' + this.tellerId() + '/cashiers/' + this.cashierId() + '/txns/' + v.currencyCode),
      error: () => undefined,
    });
  }
}
