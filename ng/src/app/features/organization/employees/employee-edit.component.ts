import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { OfficeOption, OrgLookupsApi } from '../org-lookups.api';
import { DIGITS_PATTERN, NAME_PATTERN, cleanBody, useLegacyFormat } from '../org-shared';
import { EmployeesApi } from './employees.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/**
 * Routes `#/createemployee/` (S2-R005) and `#/editemployee/:id` (S2-R004). Port of createemployee.html,
 * editemployee.html, CreateEmployeeController.js and EditEmployeeController.js: same fields, ids, validation
 * (name pattern on create only, numeric mobile number), permissions (CREATE_STAFF / UPDATE_STAFF), request body and
 * navigation to `#/viewemployee/<id>`.
 */
@Component({
  selector: 'mifos-employee-edit',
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
    HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/employees">{{ 'label.anchor.manageemployees' | translate }}</a></li>
        @if (isEdit()) {
          <li class="breadcrumb-item">
            <a [attr.href]="'#/viewemployee/' + (staffIdLoaded() ?? '')"
              >{{ form.controls.firstname.value }}&nbsp;{{ form.controls.lastname.value }}</a
            >
          </li>
          <li class="active breadcrumb-item">{{ 'label.anchor.editemployee' | translate }}</li>
        } @else {
          <li class="active breadcrumb-item">{{ 'label.anchor.createemployee' | translate }}</li>
        }
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ (isEdit() ? 'label.heading.editemployee' : 'label.heading.createemployee') | translate }}</h4>
          </div>
          @if (isEdit()) {
            <hr />
          } @else {
            <br />
          }
          <form [attr.name]="formName()" novalidate="" [formGroup]="form" (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="officeId"
                  >{{ 'label.input.office' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <select ng-model="formData.officeId" id="officeId" class="form-select" formControlName="officeId" chosen="offices()" [mifosChosen]="offices()">
                    @for (office of offices(); track office.id) {
                      <option [ngValue]="office.id">{{ office.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="firstname"
                  >{{ 'label.input.firstname' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input ng-model="formData.firstname" type="text" id="firstname" name="firstname" formControlName="firstname" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  @if (!isEdit() && form.controls.firstname.invalid && form.controls.firstname.dirty) {
                    <span>
                      @if (form.controls.firstname.errors?.['pattern']) {
                        <small class="error required">
                          {{ 'validation.msg.client.name.cannot.start.specialchar.ornumber' | translate }}
                        </small>
                      }
                    </span>
                  }
                  <mifos-form-validate [control]="form.controls.firstname" [submitted]="attempted()" />
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="lastname"
                  >{{ 'label.input.lastname' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input ng-model="formData.lastname" type="text" id="lastname" name="lastname" formControlName="lastname" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  @if (!isEdit() && form.controls.lastname.invalid && form.controls.lastname.dirty) {
                    <span>
                      @if (form.controls.lastname.errors?.['pattern']) {
                        <small class="error required">
                          {{ 'validation.msg.client.name.cannot.start.specialchar.ornumber' | translate }}
                        </small>
                      }
                    </span>
                  }
                  <mifos-form-validate [control]="form.controls.lastname" [submitted]="attempted()" />
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="isLoanOfficer">{{ 'label.input.isLoanOfficer' | translate }}</label>
                <div class="col-sm-3">
                  <label class="form-check">
                    <input ng-model="formData.isLoanOfficer" type="checkbox" id="isLoanOfficer" formControlName="isLoanOfficer" />
                  </label>
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="mobileNo">{{ 'label.input.mobileNo' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.mobileNo" type="text" id="mobileNo" name="mobileNo" formControlName="mobileNo" class="form-control" />
                </div>
                <div class="col-sm-2">
                  @if (form.controls.mobileNo.invalid && form.controls.mobileNo.dirty) {
                    <span>
                      @if (form.controls.mobileNo.errors?.['pattern']) {
                        <small class="required">{{ 'label.mustbenumeric' | translate }}</small>
                      }
                    </span>
                  }
                </div>
              </div>

              @if (isEdit()) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="isActive">{{ 'label.input.active' | translate }}</label>
                  <div class="col-sm-3">
                    <label class="form-check">
                      <input ng-model="formData.isActive" type="checkbox" id="isActive" formControlName="isActive" />
                    </label>
                  </div>
                </div>
              }

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2"
                  >{{ 'label.input.joinedon' | translate }}@if (!isEdit()) {<span class="required">*</span>}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.joiningDate"
                    id="joiningDate"
                    type="text"
                    mifosDatePop
                    formControlName="joiningDate"
                    class="form-control"
                    [minDate]="minDate()"
                    [maxDate]="today"
                  />
                </div>
              </div>

              <div class="offset-md-3">
                <a id="cancel" [attr.href]="isEdit() ? '#/viewemployee/' + (staffIdLoaded() ?? '') : '#/employees'">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="savePermission()">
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
export class EmployeeEditComponent implements OnInit {
  /** Set for `#/editemployee/:id`; empty for `#/createemployee/`. */
  readonly staffId = input<string | number | null>(null);

  private readonly api = inject(EmployeesApi);
  private readonly lookups = inject(OrgLookupsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();

  readonly today = new Date();
  readonly offices = signal<OfficeOption[]>([]);
  readonly attempted = signal(false);
  readonly staffIdLoaded = signal<number | null>(null);
  private readonly officeValue = signal<number | null>(null);

  readonly isEdit = computed(() => this.staffId() !== null && this.staffId() !== undefined && this.staffId() !== '');
  readonly formName = computed(() => (this.isEdit() ? 'editemployeeform' : 'createemployeeform'));
  readonly savePermission = computed(() => (this.isEdit() ? 'UPDATE_STAFF' : 'CREATE_STAFF'));
  /** Create: `minDat()` = the selected office's opening date. Edit: `min="minDate"` is never set. */
  readonly minDate = computed(() =>
    this.isEdit() ? null : (this.offices().find((o) => o.id === this.officeValue())?.openingDate ?? null),
  );

  readonly form = new FormGroup({
    officeId: new FormControl<number | null>(null),
    firstname: new FormControl<string | null>(null, Validators.required),
    lastname: new FormControl<string | null>(null, Validators.required),
    isLoanOfficer: new FormControl<boolean | null>(null),
    mobileNo: new FormControl<string | null>(null, Validators.pattern(DIGITS_PATTERN)),
    isActive: new FormControl<boolean | null>(null),
    joiningDate: new FormControl<Date | string | null>(null),
  });

  ngOnInit(): void {
    this.form.controls.officeId.valueChanges.subscribe((v) => this.officeValue.set(v));
    if (this.isEdit()) {
      this.api.get(this.staffId()!, true).subscribe((data) => {
        this.offices.set(data.allowedOffices ?? []);
        this.staffIdLoaded.set(data.id);
        this.form.patchValue({
          firstname: data.firstname ?? null,
          lastname: data.lastname ?? null,
          isLoanOfficer: data.isLoanOfficer ?? null,
          officeId: data.officeId ?? null,
          mobileNo: data.mobileNo ?? null,
          isActive: data.isActive ?? null,
          joiningDate: data.joiningDate ? this.fmt.editDate(data.joiningDate) : null,
        });
      });
    } else {
      this.form.controls.firstname.addValidators(Validators.pattern(NAME_PATTERN));
      this.form.controls.lastname.addValidators(Validators.pattern(NAME_PATTERN));
      this.lookups.officesAlphabetical().subscribe((data) => {
        this.offices.set(data);
        this.form.patchValue({ isLoanOfficer: true, officeId: data[0]?.id ?? null });
      });
    }
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    const body = cleanBody({
      officeId: v.officeId,
      firstname: v.firstname,
      lastname: v.lastname,
      isLoanOfficer: v.isLoanOfficer,
      mobileNo: v.mobileNo,
      isActive: this.isEdit() ? v.isActive : undefined,
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
      joiningDate: this.fmt.date(v.joiningDate),
    });
    const request = this.isEdit() ? this.api.update(this.staffId()!, body) : this.api.create(body);
    request.subscribe({
      next: (data) => this.bridge.navigate('/viewemployee/' + data.resourceId),
      error: () => undefined,
    });
  }
}
