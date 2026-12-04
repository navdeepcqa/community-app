import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { formatFineractDate } from '../../shared/pipes';
import { createOfficeForm, officeCommand } from './office-form';
import { Office, OfficesApi } from './offices.api';
import { LEGACY_SELECT } from '../../shared/legacy-select';

/**
 * Routes `#/createoffice` (S1-R006) and `#/editoffice/:id` (S1-R008). Port of views/organization/createoffice.html,
 * editoffice.html, CreateOfficeController.js and EditOfficeController.js with the same fields, ids, labels,
 * validation, permission (CREATE_OFFICE / UPDATE_OFFICE), request body and navigation to `#/viewoffice/<id>`.
 */
@Component({
  selector: 'mifos-office-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
        <li class="breadcrumb-item"><a href="#/offices">{{ 'label.anchor.manageoffices' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ (isEdit() ? 'label.anchor.editoffice' : 'label.anchor.createoffice') | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          @if (!isEdit()) {
            <div class="toolbar">
              <h4>{{ 'label.heading.createoffice' | translate }}</h4>
            </div>
            <br />
          }
          <form
            [attr.name]="formName()"
            novalidate=""
            [formGroup]="form"
            (ngSubmit)="submit()"
          >
            <mifos-api-validate />
            <fieldset>
              @if (isEdit()) {
                <legend>{{ 'label.heading.editoffice' | translate }}</legend>
              }
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="name"
                  >{{ 'label.input.office' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input
                    id="name"
                    type="text"
                    name="name"
                    formControlName="name"
                    class="form-control"
                    required
                    [attr.aria-describedby]="'name-error'"
                    [attr.aria-invalid]="attempted() && form.controls.name.invalid ? 'true' : null"
                  />
                </div>
                <div class="col-sm-3">
                  <mifos-form-validate [control]="form.controls.name" [submitted]="attempted()" [messageId]="'name-error'" />
                </div>
              </div>

              <div class="row mb-3" [class.ng-hide]="isEdit() && isHeadOffice()">
                <label class="col-form-label text-sm-end col-sm-2" for="parentId"
                  >{{ 'label.input.parentoffice' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <select id="parentId" class="form-select" formControlName="parentId" chosen="parents()" [mifosChosen]="parents()">
                    @for (office of parents(); track office.id) {
                      <option [ngValue]="office.id">{{ office.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="openingDate"
                  >{{ 'label.input.openedon' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input
                    id="openingDate"
                    type="text"
                    mifosDatePop
                    formControlName="openingDate"
                    class="form-control"
                    [minDate]="minDate()"
                    [maxDate]="today"
                  />
                </div>
              </div>

              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="externalId">{{ 'label.input.externalid' | translate }}</label>
                <div class="col-sm-3">
                  <input id="externalId" type="text" name="externalId" class="form-control" formControlName="externalId" />
                </div>
              </div>
              <div class="offset-md-3">
                <a id="cancel" href="#/offices">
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
export class OfficeEditComponent implements OnInit {
  /** Set for `#/editoffice/:id`; empty for `#/createoffice`. */
  readonly officeId = input<string | number | null>(null);

  private readonly api = inject(OfficesApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly form = createOfficeForm();
  readonly today = new Date();
  readonly parents = signal<Office[]>([]);
  readonly headOfficeId = signal<number | null>(null);
  readonly openingDates = signal<Map<number, number[] | undefined>>(new Map());
  readonly attempted = signal(false);
  private readonly parentValue = signal<number | null>(null);
  /** EditOfficeController hides the parent field when `parentId == id` (the first office is the head office). */
  readonly isHeadOffice = computed(() => this.headOfficeId() !== null && String(this.headOfficeId()) === String(this.officeId()));
  readonly isEdit = computed(() => this.officeId() !== null && this.officeId() !== undefined && this.officeId() !== '');
  readonly formName = computed(() => (this.isEdit() ? 'editofficeform' : 'createofficeform'));
  readonly savePermission = computed(() => (this.isEdit() ? 'UPDATE_OFFICE' : 'CREATE_OFFICE'));

  /** Create: the selected parent's opening date (CreateOfficeController.minDat). Edit: no minimum (`minDate` unset). */
  readonly minDate = computed(() => (this.isEdit() ? null : this.openingDates().get(this.parentValue() ?? -1) ?? null));

  ngOnInit(): void {
    this.form.controls.parentId.valueChanges.subscribe((v) => this.parentValue.set(v));
    if (this.isEdit()) {
      this.api.getAll().subscribe({ next: (data) => this.headOfficeId.set(data[0]?.id ?? null), error: () => undefined });
      this.api.get(this.officeId()!, true).subscribe((data) => {
        this.parents.set(data.allowedParents ?? []);
        this.form.patchValue({
          name: data.name ?? null,
          externalId: data.externalId ?? null,
          parentId: data.parentId ?? null,
          openingDate: data.openingDate ? this.editDate(data.openingDate) : null,
        });
      });
    } else {
      this.api.getAll().subscribe((data) => {
        this.parents.set(data);
        this.openingDates.set(new Map(data.map((o) => [o.id, o.openingDate])));
        this.form.controls.parentId.setValue(data[0]?.id ?? null);
      });
    }
    // ng-autofocus="true" on the name field
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#name')?.focus());
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const dateFormat = this.storage.dateFormat();
    const command = officeCommand(this.form, {
      locale: this.storage.languageCode(),
      dateFormat,
      formatDate: (d) => this.formatForRequest(d, dateFormat),
      includeParent: true,
    });
    const request = this.isEdit() ? this.api.update(this.officeId()!, command) : this.api.create(command);
    request.subscribe({
      next: (data) => this.bridge.navigate('/viewoffice/' + data.resourceId),
      // The interceptor already shows the API error (BR-8); like the legacy $resource call, nothing else happens.
      error: () => undefined,
    });
  }

  /** `dateFilter(first.date, df)`: a Date is formatted; anything else is passed through unchanged. */
  private formatForRequest(value: Date | string | null, format: string): string | undefined {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (typeof value === 'string') {
      return value;
    }
    return formatFineractDate(value, format, this.bridge.dateFilter());
  }

  /** EditOfficeController: `new Date(dateFilter(openingDate, df))`. */
  private editDate(openingDate: number[]): Date | string {
    const text = formatFineractDate(openingDate, this.storage.dateFormat(), this.bridge.dateFilter());
    const date = new Date(text);
    return isNaN(date.getTime()) ? text : date;
  }
}
