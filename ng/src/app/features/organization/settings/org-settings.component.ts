import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbTypeahead, NgbTypeaheadSelectItemEvent } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { Observable, OperatorFunction, map } from 'rxjs';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { useLegacyFormat } from '../org-shared';
import { Currency, Fund, PasswordPolicy, SettingsApi, WorkingDays } from './settings.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

const WEEK = [
  { name: 'MO', value: 'Monday', code: 'day.monday' },
  { name: 'TU', value: 'Tuesday', code: 'day.tuesday' },
  { name: 'WE', value: 'Wednesday', code: 'day.wednesday' },
  { name: 'TH', value: 'Thursday', code: 'day.thursday' },
  { name: 'FR', value: 'Friday', code: 'day.friday' },
  { name: 'SA', value: 'Saturday', code: 'day.saturday' },
  { name: 'SU', value: 'Sunday', code: 'day.sunday' },
];

/** EditWorkingDaysController: `FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU…` (a lone `,` when no day is ticked). */
export function recurrenceOf(days: { value: boolean }[]): string {
  const picked = WEEK.filter((_, i) => days[i]?.value === true).map((d) => d.name);
  return 'FREQ=WEEKLY;INTERVAL=1;BYDAY=' + (picked.length ? picked.join(',') : ',');
}

/** Route `#/workingdays` (S2-R011). Port of workingdays.html + EditWorkingDaysController.js. */
@Component({
  selector: 'mifos-working-days',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.workingDays' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset class="row mx-0">
              <legend class="px-0">{{ 'label.heading.workingDays' | translate }}</legend>
              <label class="col-form-label text-sm-end col-sm-2 width20">{{ 'label.input.workingDays' | translate }}</label>
              @for (workingDay of workingDays(); track workingDay.day) {
                <div class="row mb-3 px-0">
                  <label
                    class="col-form-label text-sm-end col-sm-2 width20"
                    [class.ng-hide]="workingDay.day === 'Monday'"
                    style="padding-right: 214px;"
                  ></label>
                  <input ng-model="workingDay.value"
                    class="col-form-label text-sm-end col-auto px-0"
                    id="workingDay.value"
                    type="checkbox"
                    [name]="'day' + $index"
                    [(ngModel)]="workingDay.value"
                    [attr.aria-label]="workingDay.code | translate"
                  />
                  <label class="col-auto px-0">{{ '' + workingDay.code + '' | translate }}</label>
                  <br />
                </div>
              }
              <div class="row mb-3 px-0">
                <label class="col-form-label text-sm-end col-sm-2 width20" for="repaymentReschedule">{{
                  'label.input.paymentsDueOnHolidays' | translate
                }}</label>
                <div class="col-sm-3">
                  <select ng-model="selectedRepaymentType" id="repaymentReschedule" name="repaymentReschedule" class="form-select" [(ngModel)]="selectedRepaymentType">
                    @for (o of options(); track o.id) {
                      <option [ngValue]="o.id">{{ o.code | translate }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3 px-0">
                <label class="col-form-label text-sm-end col-sm-2 width20" for="extendTerm">{{
                  'label.input.extendTermForDailyRepayments' | translate
                }}</label>
                <div class="col-sm-3">
                  <input id="extendTerm" type="checkbox" name="extendTerm" [(ngModel)]="extendTermForDailyRepayments" />
                </div>
              </div>
              <div class="offset-md-3">
                <a href="#/organization">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button type="submit" class="btn btn-primary" [mifosHasPermission]="'UPDATE_WORKINGDAYS'">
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
export class WorkingDaysComponent implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  readonly workingDays = signal<{ day: string; code: string; value: boolean }[]>([]);
  readonly options = signal<WorkingDays['repaymentRescheduleOptions']>([]);
  selectedRepaymentType: number | string = '';
  extendTermForDailyRepayments = false;

  ngOnInit(): void {
    this.api.workingDays().subscribe((data) => {
      this.selectedRepaymentType = data.repaymentRescheduleType.id;
      this.options.set(data.repaymentRescheduleOptions);
      this.extendTermForDailyRepayments = data.extendTermForDailyRepayments;
      const days = data.recurrence.split('=')[3].split(',');
      this.workingDays.set(WEEK.map((d) => ({ day: d.value, code: d.code, value: days.indexOf(d.name) > -1 })));
    });
  }

  submit(): void {
    const body = {
      repaymentRescheduleType: this.selectedRepaymentType,
      recurrence: recurrenceOf(this.workingDays()),
      locale: this.fmt.locale(),
      extendTermForDailyRepayments: this.extendTermForDailyRepayments,
    };
    this.api.updateWorkingDays(body).subscribe({ next: () => this.bridge.navigate('/organization/'), error: () => undefined });
  }
}

/** Route `#/passwordpreferences` (S2-R012). Port of passwordpreferences.html + EditPasswordPreferencesController.js. */
@Component({
  selector: 'mifos-password-preferences',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.passwordPreferences' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.passwordPreferences' | translate }}</h4>
          </div>
          <br />
          <form (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              @for (data of dataOptions(); track data.id) {
                <div>
                  <input
                    type="radio"
                    name="validationPolicyId"
                    [value]="'' + data.id"
                    [checked]="validationPolicyId === '' + data.id"
                    (change)="validationPolicyId = '' + data.id"
                    [attr.aria-label]="'label.' + data.key | translate"
                  />
                  {{ 'label.' + data.key | translate }}
                </div>
              }
              <div class="offset-md-3">
                <a href="#/organization">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button type="submit" class="btn btn-primary" [mifosHasPermission]="'UPDATE_PASSWORD_VALIDATION_POLICY'">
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
export class PasswordPreferencesComponent implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  readonly dataOptions = signal<PasswordPolicy[]>([]);
  /**
   * A number from the template; a string once a radio is clicked (`value={{data.id}}`), as in the baseline body.
   * AngularJS checks a radio only when the model strictly equals its string value, so the active policy (a number)
   * shows no radio selected until the user picks one — the baseline does the same.
   */
  validationPolicyId: number | string | undefined;

  ngOnInit(): void {
    this.api.passwordPolicies().subscribe((data) => {
      this.dataOptions.set(data);
      for (const p of data) {
        if (p.active === true) {
          this.validationPolicyId = p.id;
        }
      }
    });
  }

  submit(): void {
    const body = this.validationPolicyId === undefined ? {} : { validationPolicyId: this.validationPolicyId };
    this.api.updatePasswordPreference(body).subscribe({
      next: () => this.bridge.navigate('/organization/'),
      error: () => undefined,
    });
  }
}

/** AngularJS `filter:$viewValue` over objects: substring match on any property, case-insensitive. */
function anyField(item: Record<string, unknown>, text: string): boolean {
  const needle = text.toLowerCase();
  return Object.entries(item).some(
    ([k, v]) => k.charAt(0) !== '$' && v !== null && v !== undefined && typeof v !== 'object' && String(v).toLowerCase().includes(needle),
  );
}

/** Route `#/currconfig` (S2-R001). Port of currencyconfig.html + CurrencyConfigController.js. */
@Component({
  selector: 'mifos-currency-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, NgbTypeahead, ApiValidateComponent, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.currencyconfig' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="float-end">
            <a
              (click)="hideview.set(true)"
              [class.ng-hide]="hideview()"
              class="btn btn-primary"
              [mifosHasPermission]="'UPDATE_CURRENCY'"
              id="edit-currency"
              ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.addedit' | translate }}</a
            >
          </div>
          <br />
          <table class="table" [class.ng-hide]="hideview()">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.currencyname' | translate }}</th>
                <th>{{ 'label.heading.currencycode' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (currency of selected(); track currency.code) {
                <tr>
                  <td>{{ currency.name }}</td>
                  <td>{{ currency.code }}</td>
                </tr>
              }
            </tbody>
          </table>
          <div [class.ng-hide]="!hideview()" class="row mx-0">
            <br />
            <div class="col-md-12 row mx-0">
              <mifos-api-validate class="col-auto px-0" />
              <br />
              <div class="col-sm-4 col-md-4">
                <input ng-model="selected"
                  class="form-control input-xxlarge"
                  id="new-currency"
                  [(ngModel)]="pick"
                  placeholder="New Currency"
                  type="text"
                  autocomplete="off"
                  aria-label="New Currency"
                  [ngbTypeahead]="search"
                  [inputFormatter]="label"
                  [resultFormatter]="label"
                  (selectItem)="onSelect($event)"
                  required
                />&nbsp;&nbsp;
              </div>
              <div class="col-sm-2 col-md-2">
                <button
                  id="add-currency"
                  (click)="addCur()"
                  [mifosHasPermission]="'UPDATE_CURRENCY'"
                  class="btn btn-primary"
                  aria-label="Add currency"
                >
                  <i class="fa fa-plus"></i>
                </button>
              </div>
              <div class="clear px-0"></div>
              @for (currency of selected(); track currency.code) {
                <div class="row mx-0 px-0">
                  <div class="col-sm-4 col-md-4">
                    <input disabled="" class="form-control input-xxlarge" [attr.placeholder]="currency.displayLabel" type="text" />&nbsp;&nbsp;
                  </div>
                  <div class="col-sm-2 col-md-2">
                    <a (click)="deleteCur(currency.code)" [mifosHasPermission]="'UPDATE_CURRENCY'"
                      ><i class="fa fa-times-circle fa-2x"></i
                    ></a>
                  </div>
                </div>
              }
            </div>
            <div class="offset-md-5">
              <button id="cancel" type="reset" (click)="cancel()" class="btn btn-outline-secondary">
                {{ 'label.button.cancel' | translate }}
              </button>
              <button id="save" type="submit" (click)="submit()" [mifosHasPermission]="'UPDATE_CURRENCY'" class="btn btn-primary">
                {{ 'label.button.save' | translate }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CurrencyConfigComponent implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  readonly hideview = signal(false);
  readonly selected = signal<Currency[]>([]);
  private all: Currency[] = [];
  pick: Currency | string | undefined;

  readonly label = (c: Currency | string): string => (typeof c === 'string' ? c : (c?.displayLabel ?? ''));
  readonly search: OperatorFunction<string, readonly Currency[]> = (text$: Observable<string>) =>
    text$.pipe(map((t) => this.all.filter((c) => anyField(c, t)).slice(0, 8)));

  ngOnInit(): void {
    this.api.currencies().subscribe((data) => {
      this.selected.set(data.selectedCurrencyOptions);
      this.all = data.currencyOptions;
    });
    setTimeout(() => (document.getElementById('new-currency') as HTMLInputElement | null)?.focus());
  }

  onSelect(event: NgbTypeaheadSelectItemEvent<Currency>): void {
    this.pick = event.item;
  }

  deleteCur(code: string): void {
    const list = [...this.selected()];
    const i = list.findIndex((c) => c.code === code);
    if (i > -1) {
      list.splice(i, 1);
    }
    this.selected.set(list);
  }

  addCur(): void {
    const pick = this.pick;
    if (pick && typeof pick === 'object' && 'code' in pick) {
      this.selected.set([...this.selected(), pick]);
      const i = this.all.findIndex((c) => c.code === pick.code);
      if (i > -1) {
        this.all.splice(i, 1);
      }
    }
    this.pick = undefined;
  }

  submit(): void {
    this.api
      .updateCurrencies({ currencies: this.selected().map((c) => c.code) })
      .subscribe({ next: () => this.bridge.reloadRoute(), error: () => undefined });
  }

  cancel(): void {
    this.bridge.reloadRoute();
  }
}

/** Route `#/managefunds/` (S2-R006). Port of managefunds.html + ManageFundsController.js. */
@Component({
  selector: 'mifos-manage-funds',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.managefunds' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form name="managefundform" class="" novalidate (submit)="$event.preventDefault()">
            <legend>{{ 'label.heading.managefunds' | translate }}</legend>
            <div class="row">
              <div class="mb-3 row mx-0 px-0">
                <div class="col-md-12 row mx-0">
                  <div class="col-md-7">
                    <input
                      name="fund"
                      class="form-control"
                      [(ngModel)]="newfund"
                      [attr.placeholder]="'label.input.newfund' | translate"
                      [attr.aria-label]="'label.input.newfund' | translate"
                      type="text"
                      required
                    />
                  </div>
                  <div class="col-md-1">
                    <a class="btn btn-primary" (click)="addFund()" [mifosHasPermission]="'CREATE_FUND'"
                      ><i class="fa fa-plus"></i
                    ></a>
                  </div>
                  <div class="col-md-4">
                    <span [class.ng-hide]="!(!newfund || anyFundError())">
                      <small class="error" [class.ng-hide]="!addfunderror()">
                        {{ 'label.requiredfield' | translate }}
                      </small>
                    </span>
                  </div>
                </div>
                @for (fund of funds(); track fund.id) {
                  <div class="row mx-0 px-0">
                    <div class="col-md-6 row mx-0">
                      <div class="col-md-7">
                        <input [class.ng-hide]="fund.edit" disabled="" class="form-control" [attr.placeholder]="fund.name" type="text" />
                        <input
                          [class.ng-hide]="!fund.edit"
                          class="form-control"
                          [attr.name]="'fund' + fund.id" [name]="'fund' + fund.id"
                          [(ngModel)]="formData[fund.id]"
                          type="text"
                          required
                          [attr.aria-label]="fund.name"
                        />
                        &nbsp;&nbsp;
                      </div>
                      <div class="col-md-2">
                        <a
                          [class.ng-hide]="fund.edit"
                          class="btn btn-primary"
                          [mifosHasPermission]="'UPDATE_FUND'"
                          (click)="editFund(fund)"
                          ><i class="fa fa-edit "></i
                        ></a>
                        <a [class.ng-hide]="!fund.edit" class="btn btn-primary" [mifosHasPermission]="'UPDATE_FUND'" (click)="saveFund(fund.id)"
                          >{{ 'label.anchor.save' | translate }}
                        </a>
                      </div>
                      <div class="col-md-3">
                        <span [class.ng-hide]="!(!newfund || funderror[fund.id])">
                          <small class="error" [class.ng-hide]="!funderror[fund.id]">
                            {{ 'label.requiredfield' | translate }}
                          </small>
                        </span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ManageFundsComponent implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  readonly funds = signal<(Fund & { edit?: boolean })[]>([]);
  readonly addfunderror = signal(false);
  formData: Record<number, string> = {};
  funderror: Record<number, boolean> = {};
  newfund: string | undefined;

  ngOnInit(): void {
    this.api.funds().subscribe((d) => this.funds.set(d));
  }

  anyFundError(): boolean {
    return Object.values(this.funderror).some(Boolean);
  }

  editFund(fund: Fund & { edit?: boolean }): void {
    fund.edit = !fund.edit;
    this.formData[fund.id] = fund.name;
  }

  saveFund(id: number): void {
    if (this.formData[id]) {
      this.funderror[id] = false;
      this.api.updateFund(id, this.formData[id]).subscribe({ next: () => this.bridge.navigate('/managefunds'), error: () => undefined });
    } else {
      this.funderror[id] = true;
    }
  }

  addFund(): void {
    if (this.newfund !== undefined && this.newfund !== '') {
      this.addfunderror.set(false);
      this.api.createFund(this.newfund).subscribe({ next: () => this.bridge.navigate('/managefunds'), error: () => undefined });
    } else {
      this.addfunderror.set(true);
    }
    this.newfund = undefined;
  }
}
