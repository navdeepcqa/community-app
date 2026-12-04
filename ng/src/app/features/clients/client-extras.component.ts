import { ChangeDetectionStrategy, Component, ElementRef, Injector, OnInit, TemplateRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { formatDate } from '../../shared/format/date-format';
import { LocalStorageService } from '../../core/local-storage.service';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { useLegacyFormat } from '../organization/org-shared';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngOrderBy } from './s5-shared';
import { legacyModalOptions } from '../../shared/legacy-modal';
import { NavigationService } from '../../core/navigation.service';
import { PlainElementsDirective } from '../../shared/plain-elements.directive';
import { NumberFormatDirective } from '../../shared/number-format.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

// eslint-disable-next-line eqeqeq
const eq = (a: unknown, b: unknown): boolean => a == b;

/**
 * Route `#/addclientdocument/:clientId` (S5-R012). Port of addclientdocument.html + ClientDocumentController.js (nested
 * in CreateClientController, which also loads `/clients/template`): document type from code 34, description, file,
 * multipart POST `/clients/:id/documents` (name, description, file).
 */
@Component({
  selector: 'mifos-client-document-add',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, FormValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.uploaddocument' | translate }}</li>
      </ul>
      <form #f="ngForm" name="clientdocumentform" novalidate="" class="card card-body mb-4" (ngSubmit)="rcSubmit(f)">
        <mifos-api-validate />
        <fieldset>
          <legend>{{ 'label.heading.uploadclientdocument' | translate }}</legend>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="formData.name" mifosNgOptions [compareWith]="eq" id="name" [attr.name]="'name'" [name]="'name'" [(ngModel)]="formData.name" required="required" class="form-select">
                <option style="display:none" [ngValue]="undefined">{{ 'label.menu.selectone' | translate }}</option>
                @for (documenttype of documenttypes(); track $index) {
                  <option [ngValue]="documenttype.name">{{ documenttype.name }}</option>
                }
              </select>
            </div>
            <div class="col-sm-3">
              <mifos-form-validate [control]="f.controls['name']" [submitted]="attempted()" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.description' | translate }}</label>
            <div class="col-sm-3">
              <textarea ng-model="formData.description" rows="2" [attr.name]="'description'" [name]="'description'" [(ngModel)]="formData.description" class="form-control"></textarea>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="file">{{ 'label.input.selectfile' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input type="file" id="file" (change)="onFileSelect($event)" />
            </div>
          </div>
          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()">
              <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
            </a>
            <button id="save" type="submit" [mifosHasPermission]="'CREATE_DOCUMENT'" class="btn btn-primary">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientDocumentAddComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly eq = eq;
  readonly documenttypes = signal<any[]>([]);
  readonly attempted = signal(false);
  formData: any = {};

  ngOnInit(): void {
    // The page is wrapped in CreateClientController, which loads the client template too.
    this.api.get(['clients', 'template'], { staffInSelectedOfficeOnly: true }).subscribe({ error: () => undefined });
    this.api.get<any[]>(['codes', 34, 'codevalues']).pipe(quiet()).subscribe((data) => this.documenttypes.set(data ?? []));
  }

  onFileSelect(event: Event): void {
    this.formData.file = (event.target as HTMLInputElement).files?.[0];
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.api
      .upload(['clients', this.clientId(), 'documents'], { name: this.formData.name, description: this.formData.description, file: this.formData.file })
      .subscribe({ next: () => this.nav.go('/viewclient/' + this.clientId()), error: () => undefined });
  }
}

/**
 * Route `#/addclientidentifier/:clientId` (S5-R015). Port of addclientidentifier.html + ClientIdentifierController.js:
 * document type (first preselected), Active/Inactive status, unique id, description, POST `/clients/:id/identifiers`.
 */
@Component({
  selector: 'mifos-client-identifier-add',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, FormValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.addclientidentities' | translate }}</li>
      </ul>
      <form #f="ngForm" name="clientidentifierform" novalidate="" class="card card-body mb-4" (ngSubmit)="rcSubmit(f)">
        <mifos-api-validate />
        <fieldset>
          <legend>{{ 'label.heading.addclientidentifier' | translate }}</legend>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="documentTypeId">{{ 'label.input.documenttype' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="formData.documentTypeId" mifosNgOptions [compareWith]="eq" id="documentTypeId" [name]="'documentTypeId'" [(ngModel)]="formData.documentTypeId" required="required" class="form-select">
                @for (documenttype of documenttypes(); track documenttype.id) {
                  <option [ngValue]="documenttype.id">{{ documenttype.name }}</option>
                }
              </select>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="status">{{ 'label.input.status' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="formData.status" mifosNgOptions [compareWith]="eq" id="status" [attr.name]="'status'" [name]="'status'" [(ngModel)]="formData.status" required="required" class="form-select">
                @for (status of statusTypes; track status.id) {
                  <option [ngValue]="status.label">{{ status.label }}</option>
                }
              </select>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="documentKey">{{ 'label.input.uniqueidentification' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="formData.documentKey" id="documentKey" type="text" name="identification" [(ngModel)]="formData.documentKey" required="required" class="form-control" required />
            </div>
            <div class="col-sm-3">
              <mifos-form-validate [control]="f.controls['identification']" [submitted]="attempted()" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="description">{{ 'label.input.description' | translate }}</label>
            <div class="col-sm-3">
              <textarea ng-model="formData.description" id="description" rows="2" [attr.name]="'description'" [name]="'description'" [(ngModel)]="formData.description" class="form-control"></textarea>
            </div>
          </div>
          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()">
              <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
            </a>
            <button id="save" type="submit" [mifosHasPermission]="'CREATE_CLIENTIDENTIFIER'" class="btn btn-primary">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientIdentifierAddComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly eq = eq;
  readonly statusTypes = [
    { id: 1, label: 'Active' },
    { id: 2, label: 'Inactive' },
  ];
  readonly documenttypes = signal<any[]>([]);
  readonly attempted = signal(false);
  formData: any = {};

  ngOnInit(): void {
    this.api.get(['clients', this.clientId(), 'identifiers', 'template']).pipe(quiet()).subscribe((data: any) => {
      this.documenttypes.set(data.allowedDocumentTypes ?? []);
      this.formData.documentTypeId = data.allowedDocumentTypes?.[0]?.id;
    });
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.api.post(['clients', this.clientId(), 'identifiers'], this.formData).subscribe({
      next: (data: any) => this.nav.go('/viewclient/' + data.clientId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/addclientidentifierdocument/:clientId/:resourceId` (S5-R016). Port of addclientidentifierdocument.html +
 * UploadClientIdentifierDocumentController.js: name (required; Save disabled until valid), file, multipart POST
 * `/client_identifiers/:resourceId/documents`.
 */
@Component({
  selector: 'mifos-client-identifier-document',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [FormsModule,TranslatePipe, ApiValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.uploaddocument' | translate }}</li>
      </ul>
      <form #f="ngForm" name="clientidentifierform" novalidate="" class="card card-body mb-4" (ngSubmit)="noop()">
        <mifos-api-validate />
        <fieldset>
          <legend>{{ 'label.heading.uploadclientdocument' | translate }}</legend>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="formData.name" id="name" type="text" name="name" [(ngModel)]="formData.name" class="form-control" required />
            </div>
            <div class="col-sm-3">
              <span [class.ng-hide]="!f.controls['name']?.invalid">
                <!-- The original tests a 'req' error that is never set, so the message stays hidden. -->
                <small class="error ng-hide"> Required Field </small>
              </span>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="file">{{ 'label.input.selectfile' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="picFile" type="file" id="file" (change)="pick($event)" />
            </div>
          </div>
          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()">
              <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
            </a>
            <button id="save" type="submit" (click)="uploadPic()" [disabled]="!f.valid" class="btn btn-primary" [mifosHasPermission]="'CREATE_CLIENTIDENTIFIER'">
              {{ 'label.button.save' | translate }}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientIdentifierDocumentComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly resourceId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  formData: any = {};
  private file: File | null = null;

  ngOnInit(): void {
    // ng-autofocus="true"
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#name')?.focus());
  }

  noop(): void {
    // The original form submits to an undefined `submit()`; Save uploads through its click handler.
  }

  pick(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  uploadPic(): void {
    this.api.upload(['client_identifiers', this.resourceId(), 'documents'], { ...this.formData, file: this.file ?? undefined }).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/survey/:clientId` (S5-R017). Port of survey.html + SurveyController.js: active surveys, questions grouped by
 * component (the `<ui-tabset>`/`<tab>` elements are not UI Bootstrap 1.x directives, so the groups render one after
 * another), radio answers, Save disabled until an answer is chosen, POST `/surveys/scorecards/:surveyId`.
 */
@Component({
  selector: 'mifos-client-survey',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, PlainElementsDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.survey' | translate }}</li>
      </ul>
      <mifos-api-validate />

      <div class="card row card-body mb-4">
        <legend class="px-0">{{ 'label.heading.Survey' | translate }}</legend>
        <div class="col-md-12">
          <div class="mb-3 row mx-0">
            <label class="form-label col-sm-2">{{ 'label.surveyName' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="survey" mifosNgOptions id="surveyname" [name]="'survey'" [ngModel]="survey()" (ngModelChange)="surveySelected($event)" class="form-select">
                @if (survey() === unset) {
                  <option [ngValue]="unset" legacyUnknown></option>
                }
                <option [ngValue]="null">{{ 'label.selectsurvey' | translate }}</option>
                @for (s of surveys(); track $index) {
                  <option [ngValue]="s">{{ s.name }}</option>
                }
              </select>
            </div>
          </div>
          <br />
          <hr />
          <div>
            <ui-tabset class="marginbottom0" ui-tabset-name="surveyTabset">
              @for (component of componentGroups(); track $index) {
                <tab [attr.heading]="component[0]?.componentKey ? component[0].componentKey : 'Questions'">
                  @for (question of component; track question.id) {
                    <div class="row mb-3">
                      <label class="col-form-label text-sm-end col-sm-3">{{ question.text }}</label>
                      <div class="col-sm-9">
                        @for (option of question.responseDatas; track $index) {
                          <div class="form-check">
                            <label>
                              <input type="radio" [name]="'q' + question.id" [checked]="question.answer === option" (change)="answer(question, option)" />
                              {{ option.text }}
                            </label>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </tab>
              }
            </ui-tabset>

            <div class="offset-md-3">
              <button id="cancel" type="reset" (click)="cancel()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
              <button id="save" type="submit" (click)="submit()" [disabled]="noResponse()" class="btn btn-primary">{{ 'label.button.save' | translate }}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClientSurveyComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly storage = inject(LocalStorageService);
  readonly surveys = signal<any[]>([]);
  /**
   * When `/surveys` fails, the legacy controller throws during the digest and the select is left on AngularJS's unknown
   * option (`value="?"`) above "Select Survey"; reproduced with this sentinel.
   */
  readonly unset = {};
  readonly survey = signal<any>(null);
  readonly componentGroups = signal<any[][]>([]);
  readonly answers = signal(0);
  private surveyData: any = {};

  readonly noResponse = computed(() => {
    this.answers();
    const questions = this.surveyData.questionDatas;
    return Array.isArray(questions) ? !questions.some((q: any) => q.answer) : false;
  });

  ngOnInit(): void {
    this.api.get<any[]>(['surveys'], { isActive: true }).subscribe({
      next: (data) => this.surveys.set(data ?? []),
      error: () => this.survey.set(this.unset),
    });
  }

  surveySelected(survey: any): void {
    // Picking AngularJS's unknown option sets the model to null.
    if (survey === this.unset) {
      survey = null;
    }
    this.survey.set(survey);
    if (survey) {
      this.surveyData = survey;
      const groups: Record<string, any[]> = {};
      for (const q of survey.questionDatas ?? []) {
        const key = JSON.stringify([q.componentKey]);
        (groups[key] ??= []).push(q);
      }
      this.componentGroups.set(Object.values(groups));
      this.answers.update((n) => n + 1);
    }
  }

  answer(question: any, option: any): void {
    question.answer = option;
    this.answers.update((n) => n + 1);
  }

  submit(): void {
    const userData = this.storage.get<{ userId?: number }>('userData');
    const body: any = {
      userId: userData && typeof userData === 'object' ? userData.userId : undefined,
      clientId: this.clientId(),
      surveyId: this.surveyData.id,
      scorecardValues: [],
      surveyName: '',
      username: '',
      id: 0,
    };
    for (const q of this.surveyData.questionDatas ?? []) {
      if (q.answer) {
        body.scorecardValues.push({ questionId: q.id, responseId: q.answer.id, value: q.answer.value, createdOn: new Date().getTime() });
      }
    }
    this.api.post(['surveys', 'scorecards', this.surveyData.id], body).subscribe({
      next: () => this.nav.go('/clients/survey/' + this.clientId()),
      error: () => undefined,
    });
  }

  cancel(): void {
    this.nav.go(this.clientId() ? '/clients/survey/' + this.clientId() : '/clients');
  }
}

/**
 * Routes `#/createclientcollateral/:id` (S5-R018) and `#/viewclient/:id/editclientcollateral/:collateralId` (S5-R019).
 * Ports of createclientcollateral.html/editclientcollateral.html and their controllers: product selection, read-only
 * product details, quantity with live totals, POST/PUT `/clients/:id/collaterals` with the same reduced bodies.
 */
@Component({
  selector: 'mifos-client-collateral-edit',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, FormValidateComponent, HasPermissionDirective, NumberFormatDirective],
  template: `
    <div class="content-container">
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ (isEdit() ? 'label.heading.editcollateral' : 'label.heading.createcollateral') | translate }}</h4>
          </div>
          <br />
          <form #f="ngForm" (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              @if (!isEdit()) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="collateralId">{{ 'label.input.collateralSelection' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <select ng-model="formData.collateralId" mifosNgOptions [compareWith]="eq" id="collateralId" [name]="'collateralId'" [(ngModel)]="formData.collateralId" class="form-select"
                      (ngModelChange)="collateralProductChange($event)">
                      @for (c of collaterals(); track c.id) {
                        <option [ngValue]="c.id">{{ c.name }}</option>
                      }
                    </select>
                  </div>
                </div>
              }
              <div class="row mb-3" [class.ng-hide]="!shown()">
                <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <input ng-model="formData.name" id="name" name="name" type="text" class="form-control" [(ngModel)]="formData.name" required disabled />
                </div>
              </div>
              @if (shown() && !isEdit()) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="type">{{ 'label.input.type' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="type" name="type" type="text" class="form-control" [(ngModel)]="formData.type" disabled />
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="unitType">{{ 'label.input.unittype' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="unitType" name="unitType" class="form-control" [(ngModel)]="formData.unitType" disabled />
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="basePrice">{{ 'label.input.baseprice' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="basePrice" name="basePrice" type="text" [(ngModel)]="formData.basePrice" class="form-control" mifosNumberFormat disabled />
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="pctToBase">{{ 'label.input.pcttobase' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="pctToBase" name="pctToBase" type="text" [(ngModel)]="formData.pctToBase" class="form-control" mifosNumberFormat disabled />
                  </div>
                </div>
              }
              @if (shown()) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="quantity">{{ 'label.input.quantity' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="quantity" name="quantity" type="text" [(ngModel)]="formData.quantity" (ngModelChange)="updateValues()" class="form-control"
                      mifosNumberFormat required />
                  </div>
                  <div class="col-sm-2">
                    <!-- The edit page points this message at a form that does not exist, so it never shows there. -->
                    @if (!isEdit()) {
                      <mifos-form-validate [control]="f.controls['quantity']" [submitted]="f.submitted" />
                    }
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="total">{{ 'label.input.total' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="total" name="total" type="text" [(ngModel)]="formData.total" class="form-control" mifosNumberFormat [required]="!isEdit()" disabled />
                  </div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="totalCollateral">{{ 'label.input.totalCollateralValue' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="totalCollateral" name="totalCollateral" type="text" [(ngModel)]="formData.totalCollateral" class="form-control" mifosNumberFormat
                      [required]="!isEdit()" disabled />
                  </div>
                </div>
                <div class="offset-md-3">
                  <button id="cancel" type="reset" class="btn btn-outline-secondary" (click)="cancel()">{{ 'label.button.cancel' | translate }}</button>
                  <button id="save" type="submit" [mifosHasPermission]="'CREATE_CLIENT_COLLATERAL'" class="btn btn-primary">{{ 'label.button.save' | translate }}</button>
                </div>
              }
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ClientCollateralEditComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly collateralId = input<string | null>(null);
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly isEdit = computed(() => !!this.collateralId());
  readonly collaterals = signal<any[]>([]);
  /** `disabled == false` on create (false once a product is chosen); always shown on edit. */
  readonly productChosen = signal(false);
  readonly shown = computed(() => this.isEdit() || this.productChosen());
  formData: any = {};

  ngOnInit(): void {
    if (this.isEdit()) {
      this.api.get(['clients', this.clientId(), 'collaterals', this.collateralId()!]).pipe(quiet()).subscribe((data: any) => {
        this.formData = { name: data.name, quantity: data.quantity, total: data.total, totalCollateral: data.totalCollateral };
      });
    } else {
      this.api.get<any[]>(['collateral-management']).pipe(quiet()).subscribe((data) => this.collaterals.set(data ?? []));
    }
  }

  collateralProductChange(collateralId: unknown): void {
    this.api.get(['collateral-management', collateralId as string]).pipe(quiet()).subscribe((data: any) => {
      Object.assign(this.formData, {
        name: data.name,
        type: data.quality,
        basePrice: data.basePrice,
        pctToBase: data.pctToBase,
        unitType: data.unitType,
        collateralId,
        quantity: 0.0,
        total: 0.0,
        totalCollateral: 0.0,
      });
      this.productChosen.set(true);
    });
  }

  updateValues(): void {
    if (this.isEdit()) {
      return;
    }
    const f = this.formData;
    f.quantity = f.quantity * 1.0;
    f.total = f.quantity * f.basePrice;
    f.totalCollateral = (f.total * f.pctToBase) / 100.0;
  }

  cancel(): void {
    this.nav.go('/viewclient/' + this.clientId());
  }

  submit(): void {
    const id = this.clientId();
    if (this.isEdit()) {
      const body = { collateralId: this.collateralId(), quantity: this.formData.quantity, locale: this.fmt.locale() };
      this.api.put(['clients', id, 'collaterals', this.collateralId()!], body).subscribe({
        next: (data: any) => this.nav.go('/viewclient/' + id + '/viewclientcollateral/' + data.resourceId),
        error: () => undefined,
      });
      return;
    }
    const body = this.formData;
    body.locale = this.fmt.locale();
    for (const key of ['name', 'pctToBase', 'basePrice', 'type', 'unitType', 'total', 'totalCollateral']) {
      delete body[key];
    }
    this.api.post(['clients', id, 'collaterals'], body).subscribe({
      next: (data: any) => this.nav.go('/viewclient/' + id + '/viewclientcollateral/' + data.resourceId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/viewclient/:id/viewclientcollateral/:collateralId` (S5-R020). Port of viewclientcollateral.html +
 * ViewClientCollateralController.js: details, the first 15 loan transactions, Edit, and Delete with confirmation.
 */
@Component({
  selector: 'mifos-client-collateral-view',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe, ApiValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.clientcollateral' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ collateralId() }}</li>
      </ul>
      <div class="card card-body mb-4">
        <h3 class="bolder">
          {{ collateral()?.name }}
          <div class="mb-3 float-end">
            <a [attr.href]="'#/viewclient/' + clientId() + '/editclientcollateral/' + collateralId()" class="btn btn-primary"
              [mifosHasPermission]="'UPDATE_CLIENT_COLLATERAL_PRODUCT'"><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
            >
            <button type="button" (click)="openDelete()" class="btn btn-danger" [mifosHasPermission]="'DELETE_CLIENT_COLLATERAL_PRODUCT'">
              <i class="fa fa-trash-o"></i>&nbsp;&nbsp;{{ 'label.button.delete' | translate }}
            </button>
          </div>
        </h3>
        <hr />
        <ng-template #deleteTpl let-d="dismiss">
          <div class="modal-header silver">
            <h3 class="bolder">{{ 'label.heading.delete' | translate }}</h3>
          </div>
          <div class="modal-body">
            <mifos-api-validate />
            <br />
            <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="confirmDelete()">{{ 'label.button.confirm' | translate }}</button>
          </div>
        </ng-template>
        <div class="row">
          <div class="col-md-6">
            <table class="table table-bordered table-striped">
              <tbody><tr>
                <td>{{ 'label.heading.name' | translate }}</td>
                <td>{{ collateral()?.name }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.quantity' | translate }}</td>
                <td>{{ collateral()?.quantity }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.totalValue' | translate }}</td>
                <td>{{ collateral()?.total }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.totalCollateralValue' | translate }}</td>
                <td>{{ collateral()?.totalCollateral }}</td>
              </tr></tbody>
            </table>
          </div>
        </div>
        <div class="row">
          <h3 class="bolder px-0">Transaction Details</h3>
          <hr />
          <table class="table px-0">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.id' | translate }}</th>
                <th>{{ 'label.heading.lastRepayment' | translate }}</th>
                <th>{{ 'label.heading.remainingAmount' | translate }}</th>
                <th>{{ 'label.heading.lastRepaymentDate' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (transaction of transactions().slice(0, 15); track $index) {
                <tr class="pointer-main">
                  <td class="pointer">{{ transaction.loanId }}</td>
                  <td class="pointer">{{ transaction.lastRepayment }}</td>
                  <td class="pointer">{{ transaction.remainingAmount }}</td>
                  <td class="pointer">{{ mediumDate(transaction.lastRepaymentDate?.date) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ClientCollateralViewComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly collateralId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  readonly collateral = signal<any>(null);
  readonly transactions = signal<any[]>([]);
  readonly deleteTpl = viewChild.required<TemplateRef<unknown>>('deleteTpl');
  private ref: NgbModalRef | null = null;

  ngOnInit(): void {
    this.api.get(['clients', this.clientId(), 'collaterals', this.collateralId()]).pipe(quiet()).subscribe((data: any) => {
      this.collateral.set(data);
      const tx = data.loanTransactionData ?? [];
      for (const t of tx) {
        if (t.lastRepaymentDate) {
          t.lastRepaymentDate.date = new Date(t.lastRepaymentDate.date);
        }
      }
      this.transactions.set(tx);
    });
  }

  /** AngularJS `date` filter with its default format (`mediumDate`). */
  mediumDate(value: unknown): string {
    if (!value) {
      return '';
    }
    return formatDate(value) as string;
  }

  openDelete(): void {
    this.ref = this.modals.open(this.deleteTpl(), legacyModalOptions({ injector: this.injector }));
    this.ref.result.catch(() => undefined);
  }

  confirmDelete(): void {
    this.api.delete(['clients', this.clientId(), 'collaterals', this.collateralId()]).subscribe({
      next: () => {
        this.ref?.close('delete');
        this.nav.go('/viewclient/' + this.clientId());
      },
      error: () => undefined,
    });
  }
}

/**
 * Route `#/viewclient/:id/viewallclientcollaterals` (S5-R021). Port of viewallclientcollaterals.html +
 * ViewAllClientCollateralController.js. Its dependency list is shorter than its parameter list (`$routeParams` is
 * missing), so the original never reads the client id: it requests `/clients/collaterals` and links Create to
 * `#/createclientcollateral/`. That behaviour is kept for parity.
 */
@Component({
  selector: 'mifos-client-collaterals',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/viewclients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.collaterals' | translate }}</li>
      </ul>
      <div class="card card-body mb-4">
        <div class="toolbar">
          <h4>List of Collaterals</h4>
        </div>
        <br />
        <div class="row">
          <div class="col-md-2 col-sm-3 paddedbottom20">
            <a href="#/createclientcollateral/" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_CLIENT_COLLATERAL'"
              ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createclientcollateral' | translate }}</a
            >
          </div>
        </div>
        <table class="table">
          <thead>
            <tr class="graybg">
              <th>{{ 'label.heading.name' | translate }}</th>
              <th>{{ 'label.heading.quantity' | translate }}</th>
              <th>{{ 'label.heading.totalValue' | translate }}</th>
              <th>{{ 'label.heading.totalCollateralValue' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (collateral of rows(); track $index) {
              <tr class="pointer-main">
                <td class="pointer">{{ (collateral.name ?? '') | translate }}</td>
                <td class="pointer">{{ collateral.quantity }}</td>
                <td class="pointer">{{ collateral.totalValue }}</td>
                <td class="pointer">{{ collateral.totalCollateralValue }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ClientCollateralsComponent implements OnInit {
  private readonly api = inject(S5Api);
  readonly collaterals = signal<any[]>([]);
  readonly rows = computed(() => ngOrderBy(this.collaterals(), 'name'));

  ngOnInit(): void {
    this.api.get<any[]>(['clients', 'collaterals']).subscribe({ next: (d) => this.collaterals.set(Array.isArray(d) ? d : []), error: () => undefined });
  }
}

/**
 * Routes `#/addfamilymembers/:clientId/` (S5-R047) and `#/editfamilymember/:clientId/:familyMemberId` (S5-R046).
 * Ports of addfamilymembers.html/editfamilymembers.html + their controllers: family member fields, relationship /
 * gender / profession / marital status from `/clients/:id/familymembers/template`, date of birth, POST or PUT.
 */
@Component({
  selector: 'mifos-family-member-edit',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule,TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective],
  template: `
    <div>
      <form name="familymemberInfo" novalidate="" class="card card-body bg-light mb-4" (submit)="$event.preventDefault()">
        <mifos-api-validate />
        <fieldset>
          @for (field of textFields; track field.key) {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2" [attr.for]="field.key">{{ field.label | translate }}</label>
              <div class="col-sm-3">
                <input type="text" [attr.ng-model]="'formData.' + field.key" [id]="field.key" [name]="field.key" [(ngModel)]="formData[field.key]" class="form-control" />
              </div>
            </div>
          }
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="isDependent">{{ 'label.input.isDependent' | translate }}</label>
            <div class="col-sm-3">
              <input ng-model="formData.isDependent" type="checkbox" class="input-mini-small" id="isDependent" name="isDependent" [(ngModel)]="formData.isDependent" />
            </div>
          </div>
          @for (sel of selects; track sel.key; let first = $first) {
            <div class="row mb-3">
              <div class="col-form-label text-sm-end col-sm-2">
                <label>{{ sel.label | translate }}</label>
              </div>
              <div class="col-sm-3">
                <select [attr.ng-model]="'formData.' + sel.key" mifosNgOptions [compareWith]="eq" chosen="options()[sel.options]" [mifosChosen]="options()[sel.options]" [id]="sel.id" [name]="sel.id" [(ngModel)]="formData[sel.key]" class="form-select">
                  @for (o of options()[sel.options] ?? []; track o.id) {
                    <option [ngValue]="o.id">{{ o.name }}</option>
                  }
                </select>
              </div>
            </div>
            @if (first) {
              <div></div>
            }
          }
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2" for="dateofbirth">{{ 'label.input.dateofbirth' | translate }}</label>
            <div class="col-sm-3">
              <input ng-model="date.dateOfBirth" id="dateofbirth" type="text" name="dateofbirth" mifosDatePop [(ngModel)]="dateOfBirth" [maxDate]="restrictDate" class="form-control" />
            </div>
          </div>
          <div class="offset-md-3">
            <button id="cancel" (click)="routeTo()" class="btn btn-primary">{{ 'label.button.cancel' | translate }}</button>
            <button id="edit" (click)="save()" class="btn btn-primary">{{ (isEdit() ? 'label.button.edit' : 'label.button.submit') | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class FamilyMemberEditComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly familyMemberId = input<string | null>(null);
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly isEdit = computed(() => !!this.familyMemberId());
  readonly restrictDate = new Date();
  readonly options = signal<any>({});
  formData: any = {};
  dateOfBirth: unknown = undefined;

  readonly textFields = [
    { key: 'firstName', label: 'label.input.firstname' },
    { key: 'middleName', label: 'label.input.middlename' },
    { key: 'lastName', label: 'label.input.lastname' },
    { key: 'qualification', label: 'label.input.qualification' },
    { key: 'mobileNumber', label: 'label.input.mobileNumber' },
    { key: 'age', label: 'label.input.age' },
  ];
  readonly selects = [
    { key: 'relationshipId', id: 'relationshipIdOption', label: 'label.input.relationship', options: 'relationshipIdOptions' },
    { key: 'genderId', id: 'genderIdOption', label: 'label.input.gender', options: 'genderIdOptions' },
    { key: 'professionId', id: 'professionIdOption', label: 'label.input.profession', options: 'professionIdOptions' },
    { key: 'maritalStatusId', id: 'maritalStatusId', label: 'label.input.maritalstatus', options: 'maritalStatusIdOptions' },
  ];

  ngOnInit(): void {
    const id = this.clientId();
    this.api.get(['clients', id, 'familymembers', 'template']).pipe(quiet()).subscribe((data: any) => this.options.set(data ?? {}));
    if (this.isEdit()) {
      this.api.get(['clients', id, 'familymembers', this.familyMemberId()!]).pipe(quiet()).subscribe((data: any) => {
        this.formData = data;
        if (data.dateOfBirth) {
          this.dateOfBirth = this.fmt.editDate(data.dateOfBirth);
        }
      });
    }
  }

  routeTo(): void {
    this.nav.go('/viewclient/' + this.clientId());
  }

  save(): void {
    const body = this.formData;
    if (this.isEdit()) {
      delete body.maritalStatus;
      delete body.gender;
      delete body.profession;
      delete body.relationship;
    }
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    if (this.dateOfBirth) {
      body.dateOfBirth = this.fmt.date(this.dateOfBirth);
    }
    const request = this.isEdit()
      ? this.api.put(['clients', this.clientId(), 'familymembers', this.familyMemberId()!], body)
      : this.api.post(['clients', this.clientId(), 'familymembers'], body);
    request.subscribe({ next: () => this.routeTo(), error: () => undefined });
  }
}
