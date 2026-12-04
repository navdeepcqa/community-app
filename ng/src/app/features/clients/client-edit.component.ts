import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { RegexPatternDirective } from '../../shared/regex-pattern.directive';
import { DIGITS_PATTERN, useLegacyFormat } from '../organization/org-shared';
import { MIN_2000 } from './client-form.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Route `#/editclient/:id` (S5-R003). Port of views/clients/editclient.html + EditClientController.js: the whole
 * page is the form (`form.content-container`), disabled office select, staff, legal form switching between person
 * and non-person fields, account number (disabled), dates, and PUT /clients/:id with the same body.
 */
@Component({
  selector: 'mifos-client-edit',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, FormValidateComponent, HasPermissionDirective, RegexPatternDirective],
  template: `
    <form #f="ngForm" name="editclientform" novalidate="" class="content-container" (ngSubmit)="rcSubmit(f)">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.editclient' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <div class="card card-body mb-4">
        <fieldset>
          <legend>{{ 'label.heading.editclient' | translate }}</legend>

          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.heading.office' | translate }}:<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="officeId" mifosNgOptions [compareWith]="eq" chosen="offices" [mifosChosen]="offices()" id="officeId" [attr.name]="'officeId'" [name]="'officeId'" [ngModel]="officeId()" class="form-select" disabled="disabled">
                @for (office of offices(); track office.id) {
                  <option [ngValue]="office.id">{{ office.name }}</option>
                }
              </select>
            </div>

            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.heading.staff' | translate }}:</label>
            <div class="col-sm-3">
              <select ng-model="formData.staffId" mifosNgOptions [compareWith]="eq" chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [(ngModel)]="formData.staffId" class="form-select">
                <option [ngValue]="null">{{ 'label.menu.selectloanofficer' | translate }}</option>
                @for (staff of staffs(); track staff.id) {
                  <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                }
              </select>
            </div>
          </div>

          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.legalForm' | translate }}</label>
            <div class="col-sm-3">
              <select ng-model="formData.legalFormId" mifosNgOptions [compareWith]="eq" id="legalFormId" [name]="'legalFormId'" [(ngModel)]="formData.legalFormId" class="form-select"
                (ngModelChange)="displayPersonOrNonPersonOptions($event)">
                <option [ngValue]="null">--{{ 'label.menu.legalForm' | translate }}--</option>
                @for (legalForm of t().clientLegalFormOptions ?? []; track legalForm.id) {
                  <option [ngValue]="legalForm.id">{{ legalForm.value }}</option>
                }
              </select>
            </div>
          </div>

          @if (!showNonPersonOptions()) {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.firstname' | translate }}:<span class="required">*</span></label>
              <div class="col-sm-3">
                <input ng-model="formData.firstname" type="text" id="firstname" name="firstname" [(ngModel)]="formData.firstname" class="form-control" required />
              </div>
              <div class="col-sm-3">
                <mifos-form-validate [control]="f.controls['firstname']" [submitted]="attempted()" />
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.middlename' | translate }}:</label>
              <div class="col-sm-3">
                <input ng-model="formData.middlename" id="middlename" type="text" [attr.name]="'middlename'" [name]="'middlename'" [(ngModel)]="formData.middlename" class="form-control" />
              </div>
              <label class="col-form-label text-sm-end col-sm-2" for="isStaff">{{ 'label.input.isStaff' | translate }}</label>
              <div class="col-sm-3">
                <label class="form-check">
                  <input ng-model="formData.isStaff" type="checkbox" id="isStaff" [name]="'isStaff'" [(ngModel)]="formData.isStaff" />
                </label>
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.lastname' | translate }}:<span class="required">*</span></label>
              <div class="col-sm-3">
                <input ng-model="formData.lastname" type="text" id="lastname" name="lastname" [(ngModel)]="formData.lastname" class="form-control" required />
              </div>
              <div class="col-sm-3">
                <mifos-form-validate [control]="f.controls['lastname']" [submitted]="attempted()" />
              </div>
            </div>
          }
          @if (showNonPersonOptions()) {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.fullname' | translate }}<span class="required">*</span></label>
              <div class="col-sm-3">
                <input type="text" id="fullname" name="fullname" [(ngModel)]="formData.fullname" class="form-control" required />
              </div>
              <div class="col-sm-3">
                <mifos-form-validate [control]="f.controls['fullname']" [submitted]="attempted()" />
              </div>
            </div>
          }
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.accno' | translate }}:</label>
            <div class="col-sm-3">
              <input ng-model="formData.accountNo" id="accountNo" type="text" [attr.name]="'accountNo'" [name]="'accountNo'" [(ngModel)]="formData.accountNo" class="form-control" disabled="disabled" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.externalid' | translate }}:</label>
            <div class="col-sm-3">
              <input ng-model="formData.externalId" id="externalId" type="text" [attr.name]="'externalId'" [name]="'externalId'" [(ngModel)]="formData.externalId" class="form-control" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="mobileNo">{{ 'label.input.mobilenumber' | translate }}</label>
            <div class="col-sm-3">
              <input ng-model="formData.mobileNo" id="mobileNo" name="mobileNo" [(ngModel)]="formData.mobileNo" [mifosRegexPattern]="digitsPattern" class="form-control" />
            </div>
            <div class="col-sm-2">
              <span [class.ng-hide]="!(f.controls['mobileNo']?.invalid && f.controls['mobileNo']?.dirty)">
                <small class="required" [class.ng-hide]="!f.controls['mobileNo']?.errors?.['pattern']">
                  {{ 'label.mustbenumeric' | translate }}
                </small>
              </span>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" [class.ng-hide]="showNonPersonOptions()">{{ 'label.input.dateofbirth' | translate }}</label>
            <label class="col-form-label text-sm-end col-sm-2" [class.ng-hide]="!showNonPersonOptions()">{{ 'label.input.incorporationdate' | translate }}</label>
            <div class="col-sm-3">
              <input ng-model="date.dateOfBirth" id="dateofbirth" type="text" name="dateofbirth" mifosDatePop [(ngModel)]="date.dateOfBirth" [maxDate]="restrictDate"
                class="form-control" />
            </div>
            @if (!showNonPersonOptions()) {
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.gender' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="formData.genderId" mifosNgOptions [compareWith]="eq" id="genderId" [name]="'genderId'" [(ngModel)]="formData.genderId" class="form-select">
                  <option [ngValue]="null">--{{ 'label.menu.gender' | translate }}--</option>
                  @for (gender of t().genderOptions ?? []; track gender.id) {
                    <option [ngValue]="gender.id">{{ gender.name }}</option>
                  }
                </select>
              </div>
            }
            @if (showNonPersonOptions()) {
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.incorpValidityTillDate' | translate }}</label>
              <div class="col-sm-3">
                <input id="incorpValidityTillDate" type="text" name="incorpValidityTillDate" mifosDatePop [(ngModel)]="date.incorpValidityTillDate"
                  class="form-control" />
              </div>
            }
          </div>

          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.clienttype' | translate }}</label>
            <div class="col-sm-3">
              <select ng-model="formData.clientTypeId" mifosNgOptions [compareWith]="eq" id="clientTypeId" [name]="'clientTypeId'" [(ngModel)]="formData.clientTypeId" class="form-select">
                <option [ngValue]="null">--{{ 'label.menu.clienttype' | translate }}--</option>
                @for (c of t().clientTypeOptions ?? []; track c.id) {
                  <option [ngValue]="c.id">{{ c.name }}</option>
                }
              </select>
            </div>
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.clientclassification' | translate }}</label>
            <div class="col-sm-3">
              <select ng-model="formData.clientClassificationId" mifosNgOptions [compareWith]="eq" id="clientClassificationId" [name]="'clientClassificationId'" [(ngModel)]="formData.clientClassificationId" class="form-select">
                <option [ngValue]="null">--{{ 'label.menu.clientclassification' | translate }}--</option>
                @for (c of t().clientClassificationOptions ?? []; track c.id) {
                  <option [ngValue]="c.id">{{ c.name }}</option>
                }
              </select>
            </div>
          </div>

          @if (showNonPersonOptions()) {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="incorpNumber">{{ 'label.input.incorpNumber' | translate }}</label>
              <div class="col-sm-3">
                <input type="text" id="incorpNumber" name="incorpNumber" [(ngModel)]="formData.clientNonPersonDetails.incorpNumber" class="form-control" />
              </div>
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.mainBusinessLine' | translate }}</label>
              <div class="col-sm-3">
                <select mifosNgOptions [compareWith]="eq" id="mainBusinessLineId" name="mainBusinessLineId" [(ngModel)]="formData.clientNonPersonDetails.mainBusinessLineId" class="form-select">
                  <option [ngValue]="null">--{{ 'label.menu.mainBusinessLine' | translate }}--</option>
                  @for (m of t().clientNonPersonMainBusinessLineOptions ?? []; track m.id) {
                    <option [ngValue]="m.id">{{ m.name }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.constitution' | translate }}<span class="required"></span></label>
              <div class="col-sm-3">
                <select mifosNgOptions [compareWith]="eq" id="constitutionId" name="constitution" [(ngModel)]="formData.clientNonPersonDetails.constitutionId" class="form-select">
                  <option [ngValue]="null">--{{ 'label.menu.constitution' | translate }}--</option>
                  @for (c of t().clientNonPersonConstitutionOptions ?? []; track c.id) {
                    <option [ngValue]="c.id">{{ c.name }}</option>
                  }
                </select>
              </div>
              <div class="col-sm-2"></div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" for="remarks">{{ 'label.input.remarks' | translate }}</label>
              <div class="col-sm-3">
                <textarea type="text" id="remarks" name="remarks" [(ngModel)]="formData.clientNonPersonDetails.remarks" rows="4" class="form-control"></textarea>
              </div>
            </div>
          }

          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.submittedon' | translate }}:</label>
            <div class="col-sm-3">
              <input ng-model="date.submittedOnDate" id="submittedOnDate" type="text" name="submittedOnDate" mifosDatePop [(ngModel)]="date.submittedOnDate" [maxDate]="restrictDate"
                class="form-control" />
            </div>
          </div>

          @if (choice() === 1) {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.activationdate' | translate }}:<span class="required">*</span></label>
              <div class="col-sm-3">
                <input ng-model="date.activationDate" id="activationDate" type="text" [attr.name]="'activationDate'" [name]="'activationDate'" mifosDatePop [(ngModel)]="date.activationDate" [minDate]="min2000"
                  [maxDate]="restrictDate" class="form-control" />
              </div>
            </div>
          }
          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()">
              <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
            </a>
            <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'UPDATE_CLIENT'">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </div>
    </form>
  `,
})
export class ClientEditComponent implements OnInit {
  readonly clientId = input.required<string>();

  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();

  readonly digitsPattern = DIGITS_PATTERN;
  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;
  // eslint-disable-next-line eqeqeq
  readonly eq = (a: unknown, b: unknown): boolean => a == b;

  readonly t = signal<any>({});
  readonly offices = signal<any[]>([]);
  readonly staffs = signal<any[]>([]);
  readonly officeId = signal<number | null>(null);
  readonly showNonPersonOptions = signal(false);
  readonly choice = signal<number | undefined>(undefined);
  readonly attempted = signal(false);

  formData: any = { clientNonPersonDetails: {} };
  date: any = {};

  ngOnInit(): void {
    this.api.get(['clients', this.clientId()], { template: 'true', staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
      this.t.set(data);
      this.offices.set(data.officeOptions ?? []);
      this.staffs.set(data.staffOptions ?? []);
      this.officeId.set(data.officeId);
      const np = data.clientNonPersonDetails ?? {};
      this.formData = {
        firstname: data.firstname,
        lastname: data.lastname,
        middlename: data.middlename,
        active: data.active,
        accountNo: data.accountNo,
        staffId: data.staffId,
        externalId: data.externalId,
        isStaff: data.isStaff,
        mobileNo: data.mobileNo,
        savingsProductId: data.savingsProductId,
        genderId: data.gender?.id,
        fullname: data.fullname,
        clientNonPersonDetails: { incorpNumber: np.incorpNumber, remarks: np.remarks },
      };
      if (data.gender) {
        this.formData.genderId = data.gender.id;
      }
      if (data.clientType) {
        this.formData.clientTypeId = data.clientType.id;
      }
      if (data.clientClassification) {
        this.formData.clientClassificationId = data.clientClassification.id;
      }
      if (data.legalForm) {
        this.displayPersonOrNonPersonOptions(data.legalForm.id);
        this.formData.legalFormId = data.legalForm.id;
      }
      if (np.constitution) {
        this.formData.clientNonPersonDetails.constitutionId = np.constitution.id;
      }
      if (np.mainBusinessLine) {
        this.formData.clientNonPersonDetails.mainBusinessLineId = np.mainBusinessLine.id;
      }
      if (data.dateOfBirth) {
        this.date.dateOfBirth = this.fmt.editDate(data.dateOfBirth);
      }
      if (np.incorpValidityTillDate) {
        this.date.incorpValidityTillDate = this.fmt.editDate(np.incorpValidityTillDate);
      }
      this.date.activationDate = this.fmt.editDate(data.activationDate);
      if (data.active) {
        this.choice.set(1);
      }
      if (data.timeline?.submittedOnDate) {
        this.date.submittedOnDate = this.fmt.editDate(data.timeline.submittedOnDate);
      }
    });
  }

  displayPersonOrNonPersonOptions(legalFormId: unknown): void {
    // eslint-disable-next-line eqeqeq
    this.showNonPersonOptions.set(!(legalFormId == 1 || legalFormId == null));
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    const body = this.formData;
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    if (this.choice() === 1 && this.date.activationDate) {
      body.activationDate = this.fmt.date(this.date.activationDate);
    }
    if (this.date.dateOfBirth) {
      body.dateOfBirth = this.fmt.date(this.date.dateOfBirth);
    }
    if (this.date.submittedOnDate) {
      body.submittedOnDate = this.fmt.date(this.date.submittedOnDate);
    }
    if (this.date.incorpValidityTillDate) {
      body.clientNonPersonDetails.locale = this.fmt.locale();
      body.clientNonPersonDetails.dateFormat = this.fmt.df();
      body.clientNonPersonDetails.incorpValidityTillDate = this.fmt.date(this.date.incorpValidityTillDate);
    }
    // eslint-disable-next-line eqeqeq
    if (body.legalFormId == 1 || body.legalFormId == null) {
      delete body.fullname;
    } else {
      delete body.firstname;
      delete body.middlename;
      delete body.lastname;
    }
    this.api.put(['clients', this.clientId()], body).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}
