import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { DIGITS_PATTERN, NAME_PATTERN, useLegacyFormat } from '../organization/org-shared';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { RegexPatternDirective } from '../../shared/regex-pattern.directive';
import { DatatableEntry, buildDatatablesPayload, fieldType, initDatatableModels, updateColumnHeaders, useBlockUi } from './s5-forms';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const MIN_2000 = new Date(2000, 0, 1);

interface WizardStep {
  title: string;
  selected: boolean;
  completed: boolean;
  danger: boolean;
}

/** Field keys the address field configuration (`/fieldconfiguration/ADDRESS`) can switch on. */
const ADDRESS_FIELDS = [
  'street',
  'addressLine1',
  'addressLine2',
  'addressLine3',
  'townVillage',
  'city',
  'countyDistrict',
  'stateProvinceId',
  'countryId',
  'postalCode',
  'latitude',
  'longitude',
  'isActive',
] as const;

/**
 * Routes `#/createclient` (S5-R002) and `#/addmember` (S5-R029). Port of views/clients/createclient.html +
 * CreateClientController.js: the angular-wizard (`wizard.html`) with the client step and one step per registered
 * client datatable, office/staff/legal form, person and non-person fields, family members, the address block
 * driven by the address field configuration, the savings product option, and the same POST /clients body.
 * `?groupId=` and `?officeId=` (Add member from a group) preselect the office and staff and link back to the group.
 */
@Component({
  selector: 'mifos-client-create',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, NgTrimDirective, 
    FormsModule,
    TranslatePipe,
    NgbTooltip,
    ApiValidateComponent,
    ChosenDirective,
    DatePopDirective,
    FormValidateComponent,
    HasPermissionDirective,
    PrettifyDataTableColumnPipe,
    RegexPatternDirective,
  ],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        @if (!groupId()) {
          <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        }
        @if (groupId()) {
          <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
          <li class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + groupId()">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        }
        <li class="active breadcrumb-item">{{ 'label.anchor.createclient' | translate }}</li>
      </ul>
      <div class="wiz-container card card-body mb-4">
        <div class="row ">
          <div class="col-md-12 ">
            <h3 [class.ng-hide]="steps().length > 1">{{ steps()[0].title | translate }}</h3>
            <ul class="progress-indicator" [class.ng-hide]="!(steps().length > 1)">
              @for (s of steps(); track $index) {
                <li
                  (click)="goTo($index, true)"
                  [class.progress-current]="s.selected"
                  [class.progress-todo]="!s.completed && !s.selected"
                  [class.progress-done]="s.completed && !s.selected"
                  [class.progress-danger]="s.danger && !s.selected"
                >
                  <span class="bubble"></span><i class="fa fa-check" [class.ng-hide]="!(s.completed && !s.selected)"></i
                  ><i class="fa fa-repeat" [class.ng-hide]="!s.selected"></i
                  ><i class="fa fa-times" [class.ng-hide]="!(s.danger && !s.selected)"></i>{{ s.title | translate }}
                </li>
              }
            </ul>
          </div>
        </div>
        <div class="row ">
          <div class="steps col-md-12">
            <div class="step" [class.current]="steps()[0].selected" [class.done]="steps()[0].completed" [class.ng-hide]="!steps()[0].selected">
              <div class="card-content">
                <form #f="ngForm" name="createclientform" novalidate="" (ngSubmit)="rcSubmit(f)">
                  <mifos-api-validate />
                  <fieldset>
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2">
                        {{ 'label.input.office' | translate }} <span [class.ng-hide]="forceOffice() !== null" class="required">*</span>
                      </label>
                      <div class="col-sm-3">
                        <div [class.ng-hide]="forceOffice() !== null">
                          <select ng-model="formData.officeId" mifosNgOptions [compareWith]="eq" chosen="offices" [mifosChosen]="offices()" id="officeId" [attr.name]="'officeId'" [name]="'officeId'" [(ngModel)]="formData.officeId" class="form-select"
                            (ngModelChange)="changeOffice($event)">
                            @for (office of offices(); track office.id) {
                              <option [ngValue]="office.id">{{ office.name }}</option>
                            }
                          </select>
                        </div>
                        <div [class.ng-hide]="forceOffice() === null">
                          <p class="form-control-plaintext">{{ forceOffice()?.name }}</p>
                        </div>
                      </div>
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.staff' | translate }}</label>
                      <div class="col-sm-3">
                        <select ng-model="formData.staffId" mifosNgOptions [compareWith]="eq" chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [(ngModel)]="formData.staffId" class="form-select">
                          <option [ngValue]="null">--{{ 'label.menu.selectloanofficer' | translate }}--</option>
                          @for (staff of staffs(); track staff.id) {
                            <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                          }
                        </select>
                      </div>
                    </div>
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.legalForm' | translate }}<span class="required">*</span></label>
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
                        <label class="col-form-label text-sm-end col-sm-2" for="firstname">{{ 'label.input.firstname' | translate }}<span class="required">*</span></label>
                        <div class="col-sm-3">
                          <input ng-model="formData.firstname" type="text" id="firstname" name="firstname" [(ngModel)]="formData.firstname" class="form-control" required
                            [mifosRegexPattern]="namePattern" />
                        </div>
                        <div class="col-sm-2">
                          <span [class.ng-hide]="!(f.controls['firstname']?.invalid && f.controls['firstname']?.dirty)">
                            <small class="error required" [class.ng-hide]="!f.controls['firstname']?.errors?.['pattern']">
                              {{ 'validation.msg.client.name.cannot.start.specialchar.ornumber' | translate }}
                            </small>
                          </span>
                          <mifos-form-validate [control]="f.controls['firstname']" [submitted]="attempted()" />
                        </div>
                      </div>
                      <div class="row mb-3">
                        <label class="col-form-label text-sm-end col-sm-2" for="middlename">{{ 'label.input.middlename' | translate }}</label>
                        <div class="col-sm-3">
                          <input ng-model="formData.middlename" type="text" id="middlename" name="middlename" [(ngModel)]="formData.middlename" class="form-control"
                            [mifosRegexPattern]="namePattern" />
                        </div>
                        <div class="col-sm-2">
                          <span [class.ng-hide]="!(f.controls['middlename']?.invalid && f.controls['middlename']?.dirty)">
                            <small class="error required" [class.ng-hide]="!f.controls['middlename']?.errors?.['pattern']">
                              {{ 'validation.msg.client.name.cannot.start.specialchar.ornumber' | translate }}
                            </small>
                          </span>
                        </div>
                        <label class="col-form-label text-sm-end col-sm-2" for="isStaff">{{ 'label.input.isStaff' | translate }}</label>
                        <div class="col-sm-3">
                          <label class="form-check">
                            <input ng-model="formData.isStaff" type="checkbox" id="isStaff" [name]="'isStaff'" [(ngModel)]="formData.isStaff" />
                          </label>
                        </div>
                      </div>
                      <div class="row mb-3">
                        <label class="col-form-label text-sm-end col-sm-2" for="lastname">{{ 'label.input.lastname' | translate }}
                          <span class="required">*</span>
                        </label>
                        <div class="col-sm-3">
                          <input ng-model="formData.lastname" type="text" id="lastname" name="lastname" [(ngModel)]="formData.lastname" class="form-control"
                            [mifosRegexPattern]="namePattern" required />
                        </div>
                        <div class="col-sm-2">
                          <span [class.ng-hide]="!(f.controls['lastname']?.invalid && f.controls['lastname']?.dirty)">
                            <small class="error required" [class.ng-hide]="!f.controls['lastname']?.errors?.['pattern']">
                              {{ 'validation.msg.client.name.cannot.start.specialchar.ornumber' | translate }}
                            </small>
                          </span>
                          <mifos-form-validate [control]="f.controls['lastname']" [submitted]="attempted()" />
                        </div>
                      </div>
                    }
                    @if (showNonPersonOptions()) {
                      <div class="row mb-3">
                        <label class="col-form-label text-sm-end col-sm-2" for="fullname">{{ 'label.input.fullname' | translate }}<span class="required">*</span></label>
                        <div class="col-sm-3">
                          <input type="text" id="fullname" name="fullname" [(ngModel)]="formData.fullname" class="form-control"
                            [mifosRegexPattern]="namePattern" required />
                        </div>
                        <div class="col-sm-2">
                          <mifos-form-validate [control]="f.controls['fullname']" [submitted]="attempted()" />
                        </div>
                      </div>
                    }
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2" for="mobileNo">{{ 'label.input.mobilenumber' | translate }}</label>
                      <div class="col-sm-3">
                        <input ng-model="formData.mobileNo" type="text" id="mobileNo" name="mobileNo" [(ngModel)]="formData.mobileNo" [mifosRegexPattern]="digitsPattern" class="form-control" />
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
                        <input ng-model="first.dateOfBirth" id="dateofbirth" type="text" name="dateofbirth" mifosDatePop [(ngModel)]="first.dateOfBirth"
                          [maxDate]="restrictDate" class="form-control" />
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
                          <input id="incorpValidityTillDate" type="text" name="incorpValidityTillDate" mifosDatePop
                            [(ngModel)]="first.incorpValidityTillDate" class="form-control" />
                        </div>
                      }
                    </div>
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.clienttype' | translate }}</label>
                      <div class="col-sm-3">
                        <select ng-model="formData.clientTypeId" mifosNgOptions [compareWith]="eq" id="clienttypeId" [name]="'clienttypeId'" [(ngModel)]="formData.clientTypeId" class="form-select">
                          <option [ngValue]="null">--{{ 'label.menu.clienttype' | translate }}--</option>
                          @for (clienttype of t().clientTypeOptions ?? []; track clienttype.id) {
                            <option [ngValue]="clienttype.id">{{ clienttype.name }}</option>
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
                          <input type="text" id="incorpNumber" name="incorpNumber" [(ngModel)]="nonPerson().incorpNumber" class="form-control" />
                        </div>
                        <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.mainBusinessLine' | translate }}</label>
                        <div class="col-sm-3">
                          <select mifosNgOptions [compareWith]="eq" id="mainBusinessLineId" name="mainBusinessLineId" [(ngModel)]="nonPerson().mainBusinessLineId" class="form-select">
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
                          <select mifosNgOptions [compareWith]="eq" id="constitutionId" name="constitution" [(ngModel)]="nonPerson().constitutionId" class="form-select">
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
                          <textarea type="text" id="remarks" name="remarks" [(ngModel)]="nonPerson().remarks" rows="4" class="form-control"></textarea>
                        </div>
                      </div>
                    }
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2" for="externalId">{{ 'label.input.externalid' | translate }}</label>
                      <div class="col-sm-3">
                        <input ng-model="formData.externalId" type="text" id="externalId" name="externalId" [(ngModel)]="formData.externalId" class="form-control" />
                      </div>
                    </div>
                    <div class="row mb-3" [mifosHasPermission]="'ACTIVATE_CLIENT'">
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.active' | translate }}</label>
                      <div class="col-sm-3">
                        <input ng-model="formData.active" id="activeCheckbox" type="checkbox" [name]="'active'" [(ngModel)]="formData.active" (ngModelChange)="setChoice()" />
                      </div>
                      @if (choice() === 1) {
                        <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.activationdate' | translate }}<span class="required">*</span></label>
                        <div class="col-sm-3">
                          <input id="activationDate" type="text" name="activationdate" mifosDatePop [(ngModel)]="first.date"
                            [minDate]="min2000" [maxDate]="restrictDate" class="form-control" />
                        </div>
                      }
                    </div>
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.submittedon' | translate }}</label>
                      <div class="col-sm-3">
                        <input ng-model="first.submitondate" id="submittedon" type="text" name="submittedon" mifosDatePop [(ngModel)]="first.submitondate"
                          [minDate]="min2000" [maxDate]="restrictDate" class="form-control" />
                      </div>
                    </div>
                    <div class="row mb-3" [class.ng-hide]="!showSavingOptions()">
                      <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.opensavingsproduct' | translate }}&nbsp;</label>
                      <div class="col-sm-3">
                        <input ng-model="savings.opensavingsproduct" id="opensavingsproduct" type="checkbox" [name]="'opensavingsproduct'" [(ngModel)]="openSavings" />
                      </div>
                      <div [class.ng-hide]="!openSavings" class="row mx-0 px-0">
                        <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.savingproduct' | translate }}</label>
                        <div class="col-sm-3">
                          <select ng-model="formData.savingsProductId" mifosNgOptions [compareWith]="eq" id="savingsProductId" [name]="'savingsProductId'" [(ngModel)]="formData.savingsProductId" class="form-select">
                            <option [ngValue]="null">--{{ 'label.menu.selectsavingproduct' | translate }}--</option>
                            @for (p of savingproducts(); track p.id) {
                              <option [ngValue]="p.id">{{ p.name }}</option>
                            }
                          </select>
                        </div>
                      </div>
                    </div>
                    <div class="row mb-3">
                      <div class="row mb-3 px-0">
                        <div class="col-form-label text-sm-end col-sm-3">
                          <h3>
                            <strong>{{ 'label.heading.familymembers' | translate }}</strong>&nbsp;<a (click)="familyArray.push({})"
                              ><i class="fa fa-plus" [attr.title]="'label.button.addfamilymember' | translate"></i
                            ></a>
                          </h3>
                        </div>
                      </div>

                      @for (family of familyArray; track $index; let i = $index) {
                        <div class="px-0">
                          <div class="row mb-3">
                            <div class="col-form-label text-sm-end col-sm-2">
                              <label>{{ 'label.input.relationship' | translate }}<span class="required">*</span></label>
                            </div>
                            <div class="col-sm-3">
                              <select mifosNgOptions [compareWith]="eq" chosen="fm().relationshipIdOptions" [mifosChosen]="fm().relationshipIdOptions" id="relationshipIdOption" [name]="'relationshipIdOption' + i"
                                [(ngModel)]="family.relationshipId" class="form-select">
                                @for (o of fm().relationshipIdOptions ?? []; track o.id) {
                                  <option [ngValue]="o.id">{{ o.name }}</option>
                                }
                              </select>
                            </div>
                            <div class="col-sm-2">
                              <mifos-form-validate [control]="f.controls['addressType']" [submitted]="attempted()" />
                            </div>
                            <a (click)="familyArray.splice(i, 1)" [ngbTooltip]="'label.remove.row' | translate" class="col-auto px-0"><i class="fa fa-times"></i></a>
                          </div>
                          @for (field of familyTextFields; track field.key) {
                            <div class="row mb-3">
                              <label class="col-form-label text-sm-end col-sm-2" [attr.for]="field.key">{{ field.label | translate }}</label>
                              <div class="col-sm-3">
                                <input type="text" [id]="field.key" [name]="field.key + i" [(ngModel)]="family[field.key]" class="form-control" />
                              </div>
                            </div>
                          }
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2" for="isDependent">{{ 'label.input.isDependent' | translate }}</label>
                            <div class="col-sm-3">
                              <input type="checkbox" class="input-mini-small" id="isDependent" [attr.name]="'isDependent'" [name]="'isDependent' + i" [(ngModel)]="family.isDependent" />
                            </div>
                          </div>
                          @for (sel of familySelects; track sel.key) {
                            <div class="row mb-3">
                              <div class="col-form-label text-sm-end col-sm-2">
                                <label>{{ sel.label | translate }}</label>
                              </div>
                              <div class="col-sm-3">
                                <select mifosNgOptions [compareWith]="eq" chosen="fm()[sel.options]" [mifosChosen]="fm()[sel.options]" [id]="sel.id" [name]="sel.id + i" [(ngModel)]="family[sel.key]" class="form-select">
                                  @for (o of fm()[sel.options] ?? []; track o.id) {
                                    <option [ngValue]="o.id">{{ o.name }}</option>
                                  }
                                </select>
                              </div>
                            </div>
                          }
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2" for="dateofbirth">{{ 'label.input.dateofbirth' | translate }}</label>
                            <div class="col-sm-3">
                              <input id="dateofbirth" type="text" [name]="'familydateofbirth' + i" mifosDatePop [(ngModel)]="family.dateOfBirth"
                                [maxDate]="restrictDate" class="form-control" />
                            </div>
                          </div>
                        </div>
                      }
                    </div>

                    <div [class.ng-hide]="!enableAddress()" class="row mb-3">
                      <div class="row mb-3 px-0">
                        <div class="col-form-label text-sm-end col-sm-2">
                          <h3>
                            <strong>{{ 'label.input.address' | translate }}</strong>&nbsp;<a (click)="addressArray.push({})"
                              ><i class="fa fa-plus" [attr.title]="'label.button.addAddress' | translate"></i
                            ></a>
                          </h3>
                        </div>
                      </div>
                      @for (addr of addressArray; track $index; let i = $index) {
                        <div class="px-0">
                          <div class="row mb-3">
                            <div class="col-form-label text-sm-end col-sm-2">
                              <label>{{ 'label.input.addressType' | translate }}<span class="required">*</span></label>
                            </div>
                            <div class="col-sm-3">
                              <select mifosNgOptions [compareWith]="eq" chosen="addressTypes" [mifosChosen]="addressTypes()" [attr.name]="'addressType' + (i || '')" [name]="'addressType' + (i || '')" [(ngModel)]="addr.addressTypeId" class="form-select" required>
                                @for (o of addressTypes(); track o.id) {
                                  <option [ngValue]="o.id">{{ o.name }}</option>
                                }
                              </select>
                            </div>
                            <div class="col-sm-2">
                              <mifos-form-validate [control]="f.controls['addressType']" [submitted]="attempted()" />
                            </div>
                            <a (click)="addressArray.splice(i, 1)" [ngbTooltip]="'label.remove.row' | translate" class="col-auto px-0"><i class="fa fa-times"></i></a>
                          </div>
                          <div class="row mb-3" [class.ng-hide]="!addressConfig()['street']">
                            <div class="col-form-label text-sm-end col-sm-2">
                              <label>{{ 'label.input.street' | translate }}</label>
                            </div>
                            <div class="col-sm-3">
                              <input type="text" [attr.name]="'street'" [name]="'street' + i" [(ngModel)]="addr.street" class="form-control" />
                            </div>
                            <div class="col-sm-2">
                              <mifos-form-validate [control]="f.controls['street']" [submitted]="attempted()" />
                            </div>
                          </div>
                          @for (field of addressTextFields1; track field.key) {
                            <div class="row mb-3" [class.ng-hide]="!addressConfig()[field.key]">
                              <label class="col-form-label text-sm-end col-sm-2">{{ field.label | translate }}</label>
                              <div class="col-sm-3">
                                <input type="text" [name]="field.name + i" [(ngModel)]="addr[field.key]" class="form-control" />
                              </div>
                            </div>
                          }
                          <div class="row mb-3" [class.ng-hide]="!addressConfig()['stateProvinceId']">
                            <div class="col-form-label text-sm-end col-sm-2">
                              <label>{{ 'label.input.state_province' | translate }}</label>
                            </div>
                            <div class="col-sm-3">
                              <select mifosNgOptions [compareWith]="eq" chosen="stateOptions" [mifosChosen]="stateOptions()" [name]="'stateProvinceId' + i" [(ngModel)]="addr.stateProvinceId" class="form-select">
                                @for (o of stateOptions(); track o.id) {
                                  <option [ngValue]="o.id">{{ o.name }}</option>
                                }
                              </select>
                            </div>
                          </div>
                          <div></div>
                          <div class="row mb-3" [class.ng-hide]="!addressConfig()['countryId']">
                            <div class="col-form-label text-sm-end col-sm-2">
                              <label>{{ 'label.input.country' | translate }}</label>
                            </div>
                            <div class="col-sm-3">
                              <select mifosNgOptions [compareWith]="eq" chosen="countryOptions" [mifosChosen]="countryOptions()" [name]="'countryId' + i" [(ngModel)]="addr.countryId" class="form-select">
                                @for (o of countryOptions(); track o.id) {
                                  <option [ngValue]="o.id">{{ o.name }}</option>
                                }
                              </select>
                            </div>
                          </div>
                          @for (field of addressTextFields2; track field.key) {
                            <div class="row mb-3" [class.ng-hide]="!addressConfig()[field.key]">
                              <label class="col-form-label text-sm-end col-sm-2">{{ field.label | translate }}</label>
                              <div class="col-sm-3">
                                <input type="text" [name]="field.name + i" [(ngModel)]="addr[field.key]" class="form-control" />
                              </div>
                            </div>
                          }
                          <div class="row mb-3" [class.ng-hide]="!addressConfig()['isActive']">
                            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.is_active' | translate }} </label>
                            <div class="col-sm-3">
                              <input class="input-mini-small" type="checkbox" [attr.name]="'isActive'" [name]="'isActive' + i" [(ngModel)]="addr.isActive" />
                            </div>
                          </div>
                        </div>
                      }
                    </div>
                    <div class="float-end">
                      @if (datatables()) {
                        <button id="save1" type="button" class="btn btn-primary" (click)="next()">
                          {{ 'label.button.proceed' | translate }}
                        </button>
                      }
                      @if (!datatables()) {
                        <div>
                          <a id="cancel" [attr.href]="cancel()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                          <button id="save" type="submit" class="btn btn-primary" [class.ng-hide]="blockUi()" [mifosHasPermission]="'CREATE_CLIENT'">
                            {{ 'label.button.save' | translate }}
                          </button>
                          <button type="button" class="btn btn-info" [class.ng-hide]="!blockUi()">
                            <strong>{{ 'label.button.processing' | translate }}</strong>
                          </button>
                        </div>
                      }
                    </div>
                  </fieldset>
                </form>
              </div>
            </div>
            @for (datatable of datatables() ?? []; track $index; let di = $index, last = $last) {
              <div class="step" [class.current]="steps()[di + 1]?.selected" [class.done]="steps()[di + 1]?.completed"
                [class.ng-hide]="!steps()[di + 1]?.selected">
                <div class="card-content">
                  <form ngNativeValidate (ngSubmit)="submit()">
                    <mifos-api-validate />
                    <fieldset>
                      <legend>{{ datatable.registeredTableName }}</legend>
                      @for (columnHeader of datatable.columnHeaderData; track $index; let ci = $index) {
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-3"
                            >{{ columnHeader.columnName | prettifyDataTableColumn }}
                            <span [class.ng-hide]="columnHeader.isColumnNullable" class="required">*</span>
                          </label>
                          <div class="col-sm-3">
                            <input [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'TEXT'" type="text" [name]="'t' + di + '_' + ci"
                              [(ngModel)]="dt[di].formData.data[columnHeader.columnName]" class="form-control" />
                            <input [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'DATE'" type="text" mifosDatePop [name]="'d' + di + '_' + ci"
                              [(ngModel)]="dt[di].formDat.data[columnHeader.columnName]" class="form-control" />
                            <div [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'DATETIME'" class="form-inline">
                              <div class="row mb-3">
                                <input type="text" mifosDatePop [name]="'dd' + di + '_' + ci" [(ngModel)]="dateTimeOf(di, columnHeader.columnName).date"
                                  class="form-control col-auto px-0" />
                              </div>
                              <div class="row mb-3">
                                <input type="time" placeholder="HH:MM:SS" [name]="'dt' + di + '_' + ci"
                                  [(ngModel)]="dateTimeOf(di, columnHeader.columnName).time" class="form-control col-auto px-0" />
                              </div>
                            </div>
                            <div [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'BOOLEAN'">
                              <label class="form-check form-check-inline">
                                <input type="radio" [name]="'b' + di + '_' + ci" [(ngModel)]="dt[di].formData.data[columnHeader.columnName]" value="true" />
                                {{ 'label.input.true' | translate }}
                              </label>
                              <label class="form-check form-check-inline">
                                <input type="radio" [name]="'b' + di + '_' + ci" [(ngModel)]="dt[di].formData.data[columnHeader.columnName]" value="false" />
                                {{ 'label.input.false' | translate }}
                              </label>
                            </div>
                            <span>
                              @if (columnHeader.columnDisplayType === 'CODELOOKUP') {
                                <select mifosNgOptions [compareWith]="eq" [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'SELECT'" [name]="'s' + di + '_' + ci"
                                  [(ngModel)]="dt[di].formData.data[columnHeader.columnName]" class="form-select">
                                  <option [ngValue]="null">{{ 'label.selectone' | translate }}</option>
                                  @for (v of columnHeader.columnValues; track $index) {
                                    <option [ngValue]="v.id">{{ v.value }}</option>
                                  }
                                </select>
                              }
                              @if (columnHeader.columnDisplayType === 'CODEVALUE') {
                                <select mifosNgOptions [compareWith]="eq" [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'SELECT'" [name]="'s' + di + '_' + ci"
                                  [(ngModel)]="dt[di].formData.data[columnHeader.columnName]" class="form-select">
                                  <option [ngValue]="null">{{ 'label.selectone' | translate }}</option>
                                  @for (v of columnHeader.columnValues; track $index) {
                                    <option [ngValue]="v.value">{{ v.value }}</option>
                                  }
                                </select>
                              }
                            </span>
                          </div>
                        </div>
                      }
                      @if (!last) {
                        <div class="float-end">
                          <button id="save4" type="button" class="btn btn-primary" (click)="next()">
                            {{ 'label.button.proceed' | translate }}
                          </button>
                        </div>
                      }
                      @if (last) {
                        <div class="offset-md-5">
                          <a id="cancel2" [attr.href]="cancel()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                          <button id="save2" type="submit" class="btn btn-primary" [class.ng-hide]="blockUi()" [mifosHasPermission]="'CREATE_CLIENT'">
                            {{ 'label.button.save' | translate }}
                          </button>
                          <button type="button" class="btn btn-info" [class.ng-hide]="!blockUi()">
                            <strong>{{ 'label.button.processing' | translate }}</strong>
                          </button>
                        </div>
                      }
                    </fieldset>
                  </form>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClientCreateComponent implements OnInit {
  /** `?groupId=` (Add member / create client from a group). */
  readonly groupId = input<string | null>(null);
  /** `?officeId=`. */
  readonly officeId = input<string | null>(null);

  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly blockUi = useBlockUi();

  readonly namePattern = NAME_PATTERN;
  readonly digitsPattern = DIGITS_PATTERN;
  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;
  readonly fieldType = fieldType;

  readonly t = signal<any>({});
  readonly offices = signal<any[]>([]);
  readonly staffs = signal<any[]>([]);
  readonly savingproducts = signal<any[]>([]);
  readonly forceOffice = signal<any | null>(null);
  readonly showNonPersonOptions = signal(false);
  readonly showSavingOptions = signal(false);
  readonly choice = signal<number | undefined>(undefined);
  readonly attempted = signal(false);
  readonly enableAddress = signal(false);
  readonly addressTypes = signal<any[]>([]);
  readonly countryOptions = signal<any[]>([]);
  readonly stateOptions = signal<any[]>([]);
  readonly addressConfig = signal<Record<string, boolean>>({});
  readonly fm = signal<any>({});
  readonly datatables = signal<any[] | undefined>(undefined);
  readonly steps = signal<WizardStep[]>([{ title: 'label.heading.createclient', selected: true, completed: false, danger: false }]);
  readonly cancel = computed(() => (this.groupId() ? '#/viewgroup/' + this.groupId() : '#/clients'));
  /** `formData.clientNonPersonDetails` (ng-model creates it only when a non-person field is set). */
  readonly nonPerson = signal<any>({});
  /** ng-options matching: the empty option stands for null/undefined, ids compare loosely like \`==\`. */
  // eslint-disable-next-line eqeqeq
  readonly eq = (a: unknown, b: unknown): boolean => a == b;

  /** `scope.formData`: keys appear as the user (or the controller) sets them, like ng-model. */
  /** As in CreateClientController: `address` and `familyMembers` exist from the start (so they lead the JSON body). */
  formData: any = { address: [], familyMembers: [] };
  /** `scope.first`: the date pickers. */
  first: any = { date: new Date(), submitondate: new Date() };
  openSavings = false;
  familyArray: any[] = [];
  addressArray: any[] = [];
  dt: DatatableEntry[] = [];

  readonly familyTextFields = [
    { key: 'firstName', label: 'label.input.firstname' },
    { key: 'middleName', label: 'label.input.middlename' },
    { key: 'lastName', label: 'label.input.lastname' },
    { key: 'qualification', label: 'label.input.qualification' },
    { key: 'mobileNumber', label: 'label.input.mobileNumber' },
    { key: 'age', label: 'label.input.age' },
  ];
  readonly familySelects = [
    { key: 'genderId', id: 'genderIdOption', label: 'label.input.gender', options: 'genderIdOptions' },
    { key: 'professionId', id: 'professionIdOption', label: 'label.input.profession', options: 'professionIdOptions' },
    { key: 'maritalStatusId', id: 'maritalStatusId', label: 'label.input.maritalstatus', options: 'maritalStatusIdOptions' },
  ];
  readonly addressTextFields1 = [
    { key: 'addressLine1', name: 'addressline1', label: 'label.input.addressline1' },
    { key: 'addressLine2', name: 'addressline2', label: 'label.input.addressline2' },
    { key: 'addressLine3', name: 'addressline3', label: 'label.input.addressline3' },
    { key: 'city', name: 'city', label: 'label.input.city' },
    { key: 'townVillage', name: 'town_village', label: 'label.input.town_village' },
    { key: 'countyDistrict', name: 'county_district', label: 'label.input.county_district' },
  ];
  readonly addressTextFields2 = [
    { key: 'postalCode', name: 'postal_code', label: 'label.input.postal_code' },
    { key: 'latitude', name: 'latitude', label: 'label.input.latitude' },
    { key: 'longitude', name: 'longitude', label: 'label.input.longitude' },
  ];

  ngOnInit(): void {
    const query: Record<string, string | boolean> = { staffInSelectedOfficeOnly: true };
    if (this.groupId()) {
      query['groupId'] = this.groupId()!;
    }
    if (this.officeId()) {
      query['officeId'] = this.officeId()!;
    }
    this.api.get(['clients', 'template'], query).pipe(quiet()).subscribe((data: any) => {
      this.t.set(data);
      this.offices.set(data.officeOptions ?? []);
      this.staffs.set(data.staffOptions ?? []);
      this.formData.officeId = data.officeOptions?.[0]?.id;
      this.savingproducts.set(data.savingProductOptions ?? []);
      if (data.datatables !== undefined) {
        const tables = data.datatables ?? [];
        tables.forEach((table: any) => updateColumnHeaders(table.columnHeaderData));
        this.dt = initDatatableModels(tables, this.fmt.locale());
        this.datatables.set(tables);
        this.steps.update((s) => [
          ...s,
          ...tables.map((table: any) => ({ title: table.registeredTableName, selected: false, completed: false, danger: false })),
        ]);
      }
      if ((data.savingProductOptions ?? []).length > 0) {
        this.showSavingOptions.set(true);
      }
      if (this.officeId()) {
        this.formData.officeId = this.officeId();
        // eslint-disable-next-line eqeqeq
        const found = (data.officeOptions ?? []).find((o: any) => o.id == this.officeId());
        if (found) {
          this.forceOffice.set(found);
        }
      }
      if (this.groupId() && data.staffId !== undefined) {
        this.formData.staffId = data.staffId;
      }
      this.enableAddress.set(data.isAddressEnabled === true);
      if (data.isAddressEnabled === true) {
        this.addressTypes.set(data.address?.[0]?.addressTypeIdOptions ?? []);
        this.countryOptions.set(data.address?.[0]?.countryIdOptions ?? []);
        this.stateOptions.set(data.address?.[0]?.stateProvinceIdOptions ?? []);
        this.api.get<any[]>(['fieldconfiguration', 'ADDRESS']).pipe(quiet()).subscribe((fields) => {
          const config: Record<string, boolean> = {};
          for (const f of fields ?? []) {
            const enabled = f.is_enabled === undefined ? f.isEnabled : f.is_enabled;
            if ((ADDRESS_FIELDS as readonly string[]).includes(f.field)) {
              config[f.field] = enabled === true || enabled === 'true';
            }
          }
          this.addressConfig.set(config);
        });
      }
      this.fm.set(data.familyMemberOptions ?? {});
    });
  }

  dateTimeOf(index: number, column: string): { date?: unknown; time?: unknown } {
    const data = this.dt[index].formDat.data;
    return (data[column] ??= {}) as { date?: unknown; time?: unknown };
  }

  displayPersonOrNonPersonOptions(legalFormId: unknown): void {
    // eslint-disable-next-line eqeqeq
    this.showNonPersonOptions.set(!(legalFormId == 1 || legalFormId === null || legalFormId === undefined));
  }

  changeOffice(officeId: unknown): void {
    this.api.get(['clients', 'template'], { staffInSelectedOfficeOnly: true, officeId: officeId as number }).pipe(quiet()).subscribe((data: any) => {
      this.staffs.set(data.staffOptions ?? []);
      this.savingproducts.set(data.savingProductOptions ?? []);
    });
  }

  setChoice(): void {
    this.choice.set(this.formData.active ? 1 : 0);
  }

  /** `wz-next`: mark the current step completed and show the next one. */
  next(): void {
    this.steps.update((steps) => {
      const index = steps.findIndex((s) => s.selected);
      return steps.map((s, i) => ({
        ...s,
        completed: i === index ? true : s.completed,
        selected: i === index + 1 ? true : i === index && index + 1 < steps.length ? false : s.selected,
      }));
    });
  }

  /** Clicking a step header (`goTo(step, true)`): only moves backwards or to completed steps; never validates step 1. */
  goTo(index: number, _onClick: boolean): void {
    const current = this.steps().findIndex((s) => s.selected);
    if (index === current) {
      return;
    }
    this.steps.update((steps) => steps.map((s, i) => ({ ...s, selected: i === index })));
  }

  /** `rc-submit`: only a valid form submits. */
  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.submit();
  }

  submit(): void {
    const body: any = this.formData;
    let reqDate = this.fmt.date(this.first.date);
    body.locale = this.fmt.locale();
    body.active = body.active || false;
    body.dateFormat = this.fmt.df();
    body.activationDate = reqDate;
    const tables = this.datatables();
    if (tables && tables.length > 0) {
      body.datatables = buildDatatablesPayload(tables, this.dt, this.fmt);
    } else {
      delete body.datatables;
    }
    if (this.groupId()) {
      body.groupId = this.groupId();
    }
    if (this.officeId()) {
      body.officeId = this.officeId();
    }
    if (this.first.submitondate) {
      reqDate = this.fmt.date(this.first.submitondate);
      body.submittedOnDate = reqDate;
    }
    if (this.first.dateOfBirth) {
      body.dateOfBirth = this.fmt.date(this.first.dateOfBirth);
    }
    // eslint-disable-next-line eqeqeq
    if (body.legalFormId == 1 || body.legalFormId == null) {
      delete body.fullname;
    } else {
      delete body.firstname;
      delete body.middlename;
      delete body.lastname;
    }
    if (Object.values(this.nonPerson()).some((v) => v !== undefined)) {
      body.clientNonPersonDetails = this.nonPerson();
    }
    if (this.first.incorpValidityTillDate) {
      body.clientNonPersonDetails ??= {};
      body.clientNonPersonDetails.locale = this.fmt.locale();
      body.clientNonPersonDetails.dateFormat = this.fmt.df();
      body.clientNonPersonDetails.incorpValidityTillDate = this.fmt.date(this.first.incorpValidityTillDate);
    }
    if (!this.openSavings) {
      body.savingsProductId = null;
    }
    if (this.enableAddress()) {
      body.address = [];
      for (const a of this.addressArray) {
        const temp: any = {};
        const copy = (from: string, to = from) => {
          if (a[from]) {
            temp[to] = a[from];
          }
        };
        copy('addressTypeId');
        copy('street');
        copy('addressLine1');
        copy('addressLine2');
        copy('addressLine3');
        copy('townVillage', 'townVlage');
        copy('city');
        copy('countyDistrict');
        copy('countryId');
        copy('stateProvinceId');
        copy('postalCode');
        copy('latitude');
        copy('longitude');
        copy('isActive');
        body.address.push(temp);
      }
    }
    // Legacy pushes onto the existing array without clearing it (a resubmit after an error repeats the members).
    body.familyMembers ??= [];
    for (const m of this.familyArray) {
      const temp: any = {};
      for (const key of ['relationshipId', 'firstName', 'middleName', 'lastName', 'qualification', 'mobileNumber', 'age', 'isDependent', 'genderId', 'professionId', 'maritalStatusId']) {
        if (m[key]) {
          temp[key] = m[key];
        }
      }
      if (m.dateOfBirth) {
        temp.dateOfBirth = this.fmt.date(m.dateOfBirth);
      }
      temp.locale = this.fmt.locale();
      temp.dateFormat = this.fmt.df();
      body.familyMembers.push(temp);
    }
    this.api.post(['clients'], body).subscribe({
      next: (data: any) => this.nav.go('/viewclient/' + data.clientId),
      error: () => undefined,
    });
  }
}
