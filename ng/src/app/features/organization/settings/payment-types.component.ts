import { ChangeDetectionStrategy, Component, Injector, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { openConfirm } from '../confirm-modal.component';
import { cleanBody } from '../org-shared';
import { PaymentType, SettingsApi } from './settings.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/** Route `#/viewpaymenttype/` (S2-R013). Port of viewpaymenttype.html + ViewPaymentTypeController.js. */
@Component({
  selector: 'mifos-payment-type-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, ApiValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.paymentTypes' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.anchor.paymentTypes' | translate }}</h4>
            <div class="float-end">
              <div class="btn-group">
                <a href="#/createPaymentType/" class="btn btn-primary" [mifosHasPermission]="'CREATE_PAYMENTTYPE'"
                  ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.paymenttype' | translate }}</a
                >
              </div>
            </div>
          </div>
          <br />
          <div>
            <table class="table  table-striped">
              <thead>
                <tr>
                  <th>{{ 'label.heading.name' | translate }}</th>
                  <th>{{ 'label.heading.description' | translate }}</th>
                  <th>{{ 'label.heading.iscashpayment' | translate }}</th>
                  <th>{{ 'label.heading.position' | translate }}</th>
                  <th></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (paymentType of paymentTypes(); track paymentType.id) {
                  <tr>
                    <td class="col-md-3">
                      <span>{{ paymentType.name }}</span>
                    </td>
                    <td class="col-md-4">
                      <span>{{ paymentType.description }}</span>
                    </td>
                    <td class="col-md-1">
                      <span>{{ paymentType.isCashPayment }}</span>
                    </td>
                    <td class="col-md-1">
                      <span>{{ paymentType.position }}</span>
                    </td>
                    <td class="col-md-1">
                      <a
                        type="button"
                        class="btn btn-primary"
                        [mifosHasPermission]="'UPDATE_PAYMENTTYPE'"
                        (click)="showEdit(paymentType.id)"
                        ><i class="fa fa-edit "></i
                      ></a>
                    </td>
                    <td class="col-md-1">
                      <a
                        class="delete"
                        type="button"
                        [mifosHasPermission]="'DELETE_PAYMENTTYPE'"
                        (click)="deletePaymentType(paymentType.id)"
                        ><i class="fa fa-times-circle fa-2x"></i>
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class PaymentTypeListComponent implements OnInit {
  private readonly api = inject(SettingsApi);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly bridge = inject(LegacyBridgeService);
  readonly paymentTypes = signal<PaymentType[]>([]);

  ngOnInit(): void {
    this.api.paymentTypes().subscribe((d) => this.paymentTypes.set(d));
  }

  showEdit(id: number): void {
    this.bridge.navigate('/editPaymentType/' + id);
  }

  deletePaymentType(id: number): void {
    openConfirm(this.modals, 'label.heading.delete', () => this.api.deletePaymentType(id), false, this.injector).then(
      () => this.bridge.reloadRoute(),
      () => undefined,
    );
  }
}

/**
 * Routes `#/createPaymentType/` (S2-R014) and `#/editPaymentType/:id` (S2-R015). Port of createpaymenttype.html,
 * editpaymenttype.html and their controllers: name required on create only, `isCashPayment` sent as false when
 * unticked, back to `#/viewpaymenttype/` on success.
 */
@Component({
  selector: 'mifos-payment-type-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, ReactiveFormsModule, TranslatePipe, ApiValidateComponent, FormValidateComponent, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        @if (isEdit()) {
          <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
          <li class="breadcrumb-item"><a href="#/viewpaymenttype">{{ 'label.heading.paymenttype' | translate }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.anchor.editpaymenttype' | translate }} </li>
        } @else {
          <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a> </li>
          <li class="breadcrumb-item"><a href="#/viewpaymenttype">{{ 'label.anchor.paymentTypes' | translate }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.anchor.createpaymenttype' | translate }} </li>
        }
      </ul>
      <div class="card">
        <div class="content">
          @if (!isEdit()) {
            <div class="toolbar">
              <h4>{{ 'label.anchor.createpaymenttype' | translate }}</h4>
            </div>
            <br />
          }
          <form name="createpaymenttype" novalidate="" [formGroup]="form" (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="name"
                  >{{ 'label.anchor.paymentTypes' | translate }}@if (!isEdit()) {<span class="required">*</span>}</label
                >
                <div class="col-sm-3">
                  <input type="text" id="name" name="name" formControlName="name" class="form-control" />
                </div>
                @if (!isEdit()) {
                  <div class="col-sm-3">
                    <mifos-form-validate [control]="form.controls.name" [submitted]="attempted()" />
                  </div>
                }
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="description">{{ 'label.input.description' | translate }}</label>
                <div class="col-sm-3">
                  <textarea ng-model="formData.description" id="description" name="description" formControlName="description" class="form-control"></textarea>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="iscashpayment">{{ 'label.input.iscashpayment' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.isCashPayment" type="checkbox" id="iscashpayment" formControlName="isCashPayment" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="position">{{ 'label.input.position' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.position" type="text" id="position" name="position" formControlName="position" class="form-control" />
                </div>
              </div>
              <div class="offset-md-2 paddedleft">
                <a id="cancel" href="#/viewpaymenttype" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                <button
                  id="save"
                  type="submit"
                  class="btn btn-primary"
                  [mifosHasPermission]="isEdit() ? 'UPDATE_PAYMENTTYPE' : 'CREATE_PAYMENTTYPE'"
                >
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
export class PaymentTypeEditComponent implements OnInit {
  readonly paymentTypeId = input<string | number | null>(null);
  private readonly api = inject(SettingsApi);
  private readonly bridge = inject(LegacyBridgeService);
  readonly attempted = signal(false);
  readonly isEdit = computed(() => this.paymentTypeId() !== null && this.paymentTypeId() !== undefined && this.paymentTypeId() !== '');

  readonly form = new FormGroup({
    name: new FormControl<string | null>(null),
    description: new FormControl<string | null>(null),
    isCashPayment: new FormControl<boolean | null>(null),
    position: new FormControl<string | number | null>(null),
  });

  ngOnInit(): void {
    if (this.isEdit()) {
      this.api.paymentType(this.paymentTypeId()!).subscribe((d) =>
        this.form.patchValue({
          name: d.name ?? null,
          description: d.description ?? null,
          isCashPayment: d.isCashPayment ?? null,
          position: d.position ?? null,
        }),
      );
    } else {
      this.form.controls.name.setValidators(Validators.required);
      setTimeout(() => (document.getElementById('name') as HTMLInputElement | null)?.focus());
    }
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    const body = cleanBody({ ...v, isCashPayment: v.isCashPayment || false });
    const request = this.isEdit()
      ? this.api.updatePaymentType(this.paymentTypeId()!, body)
      : this.api.createPaymentType(body);
    request.subscribe({ next: () => this.bridge.navigate('/viewpaymenttype/'), error: () => undefined });
  }
}
