import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { OfficeOption, OrgLookupsApi } from '../org-lookups.api';
import { cleanBody, useLegacyFormat } from '../org-shared';
import { CashMgmtApi, Teller } from './cashmgmt.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/** AngularJS `filter:text` on whole objects: case-insensitive substring on any primitive value, nested too. */
export function objectMatches(value: unknown, text: string): boolean {
  const needle = (text || '').toLowerCase();
  if (!needle) {
    return true;
  }
  const visit = (v: unknown): boolean => {
    if (v === null || v === undefined) {
      return false;
    }
    if (typeof v === 'object') {
      return Object.entries(v as Record<string, unknown>).some(([k, inner]) => k.charAt(0) !== '$' && visit(inner));
    }
    return String(v).toLowerCase().includes(needle);
  };
  return visit(value);
}

/** Teller statuses offered by Create/EditTellerController. */
export const TELLER_STATUSES = [
  { id: 300, code: '300', value: 'Active' },
  { id: 400, code: '400', value: 'Inactive' },
];

/** Route `#/tellers` (S2-R017). Port of tellers.html + TellersController.js. */
@Component({
  selector: 'mifos-teller-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, ApiValidateComponent, HasPermissionDirective, PaginationComponent, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.tellers' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <div class="row">
              <div class="col-md-6 row mx-0">
                <input
                  [ngModel]="filterText()"
                  (ngModelChange)="filterText.set($event); page.set(1)"
                  type="text"
                  class="form-control col-md-6"
                  [attr.placeholder]="'label.input.filterbynameexternalid' | translate"
                  [attr.aria-label]="'label.input.filterbynameexternalid' | translate"
                />
              </div>
              <div class="col-md-6">
                <div class="float-end">
                  <a href="#/createTeller" class="btn btn-primary" [mifosHasPermission]="'CREATE_TELLER'"
                    ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createteller' | translate }}</a
                  >
                </div>
              </div>
            </div>
          </div>
          <div class="clear"></div>
          <div>
            <mifos-api-validate />
            <table class="table">
              <thead>
                <tr class="graybg">
                  <th>{{ 'label.heading.cashmgmt.officeName' | translate }}</th>
                  <th>{{ 'label.heading.cashmgmt.tellerName' | translate }}</th>
                  <th>{{ 'label.heading.cashmgmt.tellerStatus' | translate }}</th>
                  <th>{{ 'label.heading.cashmgmt.tellerStartDate' | translate }}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (teller of pageRows(); track teller.id) {
                  <tr class="pointer-main">
                    <td class="pointer" (click)="routeToCashiers(teller.id)">{{ teller.officeName }}</td>
                    <td class="pointer" (click)="routeToCashiers(teller.id)">{{ teller.name }}</td>
                    <td class="pointer" (click)="routeToCashiers(teller.id)">{{ teller.status }}</td>
                    <td class="pointer" (click)="routeToCashiers(teller.id)">{{ teller.startDate | dateFormat }}</td>
                    <td>
                      <a class="btn btn-info" (click)="routeTo(teller.id)"
                        ><i class="fa fa-eye"></i>&nbsp;&nbsp;{{ 'label.button.view' | translate }}</a
                      >&nbsp;&nbsp;&nbsp;&nbsp;
                      <a [attr.href]="'#/editteller/' + teller.id" class="btn btn-primary" [mifosHasPermission]="'UPDATE_TELLER'"
                        ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                      >&nbsp;&nbsp;&nbsp;&nbsp;
                      <a class="btn btn-danger" [mifosHasPermission]="'DELETE_TELLER'" (click)="routeToDelete(teller.id)"
                        ><i class="fa fa-trash-o"></i>&nbsp;&nbsp;{{ 'label.button.delete' | translate }}</a
                      >
                    </td>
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
    </div>
  `,
})
export class TellerListComponent implements OnInit {
  private readonly api = inject(CashMgmtApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly perPage = 15;
  readonly tellers = signal<Teller[]>([]);
  readonly filterText = signal('');
  readonly page = signal(1);
  /** `orderBy:'teller.officeName'` reads a property tellers don't have, so the order is the API's. */
  readonly filtered = computed(() => this.tellers().filter((t) => objectMatches(t, this.filterText())));
  readonly pageRows = computed(() => this.filtered().slice((this.page() - 1) * this.perPage, this.page() * this.perPage));

  ngOnInit(): void {
    this.api.tellers().subscribe((d) => this.tellers.set(d));
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  routeTo(id: number): void {
    this.bridge.navigate('/viewtellers/' + id);
  }

  routeToCashiers(id: number): void {
    this.bridge.navigate('/tellers/' + id + '/cashiers/');
  }

  routeToDelete(id: number): void {
    this.api.deleteTeller(id).subscribe({
      next: () => {
        this.api.tellers().subscribe((d) => this.tellers.set(d));
        this.bridge.navigate('/tellers');
      },
      error: () => undefined,
    });
  }
}

/** Route `#/viewtellers/:id` (S2-R019). Port of viewTeller.html + ViewTellerController.js. */
@Component({
  selector: 'mifos-teller-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective, DateFormatPipe],
  template: `
    @let teller = data();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ teller?.name }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ teller?.name }}</h4>
            <div class="float-end">
              <div class="btn-group">
                <a [attr.href]="'#/editteller/' + (teller?.id ?? '')" class="btn btn-primary" [mifosHasPermission]="'UPDATE_TELLER'"
                  ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                >
              </div>
            </div>
          </div>
          <br />
          <table class="table-bordered table view-table" style="width: 350px">
            <tbody>
<tr>
              <td>{{ 'label.input.teller.office' | translate }}</td>
              <td>{{ teller?.officeName }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.description' | translate }}</td>
              <td>{{ teller?.description }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.startDate' | translate }}</td>
              <td>{{ teller?.startDate | dateFormat }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.endDate' | translate }}</td>
              <td>{{ teller?.endDate | dateFormat }}</td>
            </tr>
            <tr>
              <td>{{ 'label.input.teller.status' | translate }}</td>
              <td>{{ teller?.status }}</td>
            </tr>
</tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class TellerViewComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  private readonly api = inject(CashMgmtApi);
  readonly data = signal<Teller | null>(null);

  ngOnInit(): void {
    this.api.teller(this.tellerId()!).subscribe((d) => this.data.set(d));
  }
}

/**
 * Routes `#/createTeller` (S2-R018) and `#/editteller/:id` (S2-R026). Port of createTeller.html, editTeller.html,
 * CreateTellerController.js and EditTellerController.js (edit shows the office as text, start date required).
 */
@Component({
  selector: 'mifos-teller-edit',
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
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/tellers">{{ 'label.anchor.tellers' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ (isEdit() ? 'label.anchor.editteller' : 'label.anchor.createTeller') | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form [attr.name]="isEdit() ? 'edittellerform' : 'createtellerform'" novalidate="" [formGroup]="form" (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              @if (!isEdit()) {
                <legend>{{ 'label.heading.cashmgmt.createTeller' | translate }}</legend>
              }
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="name"
                  >{{ 'label.input.teller.name' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input id="name" type="text" name="name" formControlName="name" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  <mifos-form-validate [control]="form.controls.name" [submitted]="attempted()" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="officeId"
                  >{{ 'label.input.teller.office' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  @if (isEdit()) {
                    {{ officeName() }}
                  } @else {
                    <select ng-model="formData.officeId" id="officeId" class="form-select" formControlName="officeId" chosen="offices()" [mifosChosen]="offices()">
                      @for (office of offices(); track office.id) {
                        <option [ngValue]="office.id">{{ office.name }}</option>
                      }
                    </select>
                  }
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="description">{{ 'label.input.teller.description' | translate }}</label>
                <div class="col-sm-3">
                  @if (isEdit()) {
                    <input ng-model="formData.description" id="description" type="text" name="description" formControlName="description" class="form-control" />
                  } @else {
                    <textarea ng-model="formData.description" id="description" rows="2" name="description" formControlName="description" class="form-control"></textarea>
                  }
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="startDate"
                  >{{ 'label.input.teller.startDate' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input name="startDate" id="startDate" type="text" mifosDatePop formControlName="startDate" class="form-control" [maxDate]="today" />
                </div>
                @if (isEdit()) {
                  <div class="col-sm-3">
                    <mifos-form-validate [control]="form.controls.startDate" [submitted]="attempted()" />
                  </div>
                }
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="endDate">{{ 'label.input.teller.endDate' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.endDate" id="endDate" type="text" mifosDatePop formControlName="endDate" class="form-control" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="usage"
                  >{{ 'label.input.teller.status' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <select ng-model="formData.status" id="usage" name="usage" formControlName="status" class="form-select">
                    @if (form.controls.status.value === null) {
                      <option [ngValue]="null" legacyUnknown></option>
                    }
                    @for (s of statuses; track s.id) {
                      <option [ngValue]="s.id">{{ s.value }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="offset-md-3">
                <a id="cancel" href="#/tellers">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_TELLER'">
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
export class TellerEditComponent implements OnInit {
  readonly tellerId = input<string | number | null>(null);
  private readonly api = inject(CashMgmtApi);
  private readonly lookups = inject(OrgLookupsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  readonly statuses = TELLER_STATUSES;
  readonly today = new Date();
  readonly offices = signal<OfficeOption[]>([]);
  readonly officeName = signal('');
  readonly attempted = signal(false);
  readonly isEdit = computed(() => this.tellerId() !== null && this.tellerId() !== undefined && this.tellerId() !== '');

  readonly form = new FormGroup({
    name: new FormControl<string | null>(null, Validators.required),
    officeId: new FormControl<number | null>(null),
    description: new FormControl<string | null>(null),
    startDate: new FormControl<Date | string | null>(null),
    endDate: new FormControl<Date | string | null>(null),
    status: new FormControl<number | null>(null),
  });

  ngOnInit(): void {
    this.lookups.offices().subscribe((data) => {
      this.offices.set(data);
      if (!this.isEdit()) {
        this.form.controls.officeId.setValue(data[0]?.id ?? null);
      }
    });
    if (this.isEdit()) {
      this.form.controls.startDate.setValidators(Validators.required);
      this.api.teller(this.tellerId()!, true).subscribe((d) => {
        this.officeName.set(d.officeName ?? '');
        this.form.patchValue({
          name: d.name ?? null,
          officeId: d.officeId ?? null,
          description: d.description ?? null,
          status: d.status ? (d.status === 'ACTIVE' ? 300 : 400) : null,
          endDate: d.endDate ? this.fmt.editDate(d.endDate) : null,
          startDate: d.startDate ? this.fmt.editDate(d.startDate) : null,
        });
      });
    } else {
      this.form.controls.startDate.setValue(new Date());
    }
    setTimeout(() => (document.getElementById(this.isEdit() ? 'description' : 'name') as HTMLInputElement | null)?.focus());
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    const body = cleanBody({
      name: v.name,
      officeId: v.officeId,
      description: v.description,
      status: v.status,
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
      startDate: this.fmt.date(v.startDate),
      endDate: this.fmt.date(v.endDate),
    });
    const request = this.isEdit() ? this.api.updateTeller(this.tellerId()!, body) : this.api.createTeller(body);
    request.subscribe({ next: (d) => this.bridge.navigate('/viewtellers/' + d.resourceId), error: () => undefined });
  }
}
