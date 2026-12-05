import { ChangeDetectionStrategy, Component, Injector, OnInit, TemplateRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { useLegacyFormat } from '../organization/org-shared';
import { MIN_2000 } from './client-form.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { DatatableEntry, buildDatatablesPayload, fieldType, initDatatableModels, updateColumnHeaders } from './s5-forms';
import { TypeaheadComponent } from './s5-ui';
import { legacyModalOptions } from '../../shared/legacy-modal';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

// eslint-disable-next-line eqeqeq
const eq = (a: unknown, b: unknown): boolean => a == b;

interface WizardStep {
  title: string;
  selected: boolean;
  completed: boolean;
  danger: boolean;
}

/**
 * Routes `#/creategroup` (S5-R023) and `#/addgroup` (S5-R043, `?centerId=&officeId=` from a center). Port of
 * views/groups/creategroup.html + CreateGroupController.js: the angular-wizard with the group step and one step per
 * registered group datatable, office/staff, client members picked through the orphan-client typeahead, activation
 * and submitted dates, and POST /groups. As in the original, Save (`wz-next`) finishes the wizard and posts without the
 * client-side required checks; pressing Enter in the form goes through `rc-submit` and validates first.
 */
@Component({
  selector: 'mifos-group-create',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, 
    FormsModule,
    TranslatePipe,
    NgbTooltip,
    ApiValidateComponent,
    ChosenDirective,
    DatePopDirective,
    FormValidateComponent,
    HasPermissionDirective,
    PrettifyDataTableColumnPipe,
    TypeaheadComponent,
  ],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        @if (!centerId()) {
          <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
        }
        @if (centerId()) {
          <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
          <li class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + centerId()">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        }
        <li class="active breadcrumb-item">{{ 'label.anchor.creategroup' | translate }}</li>
      </ul>
      <div class="wiz-container card card-body mb-4">
        <div class="row ">
          <div class="col-md-12 ">
            <h3 [class.ng-hide]="steps().length > 1">{{ 'label.heading.creategroup' | translate }}</h3>
            <ul class="progress-indicator" [class.ng-hide]="!(steps().length > 1)">
              @for (s of steps(); track $index; let i = $index) {
                <li
                  [class.progress-current]="s.selected"
                  [class.progress-todo]="!s.completed && !s.selected"
                  [class.progress-done]="s.completed && !s.selected"
                  [class.progress-danger]="s.danger && !s.selected"
                >
                  <span class="bubble"></span><i class="fa fa-check" [class.ng-hide]="!(s.completed && !s.selected)"></i
                  ><i class="fa fa-repeat" [class.ng-hide]="!s.selected"></i
                  ><i class="fa fa-times" [class.ng-hide]="!(s.danger && !s.selected)"></i>{{ i === 0 ? ('label.heading.creategroup' | translate) : s.title }}
                </li>
              }
            </ul>
          </div>
        </div>
        <div class="row ">
          <div class="steps col-md-12">
            <div class="step" [class.current]="steps()[0].selected" [class.done]="steps()[0].completed" [class.ng-hide]="!steps()[0].selected">
              <form #f="ngForm" name="creategroupform" novalidate="" (ngSubmit)="rcSubmit(f)">
                <fieldset>
                  <mifos-api-validate />
                  <hr />
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2">
                      {{ 'label.input.office' | translate }}<span [class.ng-hide]="forceOffice() !== null" class="required">*</span>
                    </label>
                    <div class="col-sm-3">
                      <div [class.ng-hide]="forceOffice() !== null">
                        <select ng-model="formData.officeId" mifosNgOptions [compareWith]="eq" chosen="offices" [mifosChosen]="offices()" name="office" id="officeId" [(ngModel)]="formData.officeId"
                          (ngModelChange)="changeOffice($event)" class="form-select" [required]="forceOffice() === null">
                          <option [ngValue]="null">{{ 'label.menu.selectoffice' | translate }}</option>
                          @for (office of offices(); track office.id) {
                            <option [ngValue]="office.id">{{ office.name }}</option>
                          }
                        </select>
                      </div>
                      <div [class.ng-hide]="forceOffice() === null">
                        <p class="form-control-plaintext">{{ forceOffice()?.name }}</p>
                      </div>
                    </div>
                    <div class="col-sm-2">
                      <mifos-form-validate [control]="f.controls['office']" [submitted]="attempted()" />
                    </div>
                    <label class="col-form-label text-sm-end col-sm-2" for="externalId">{{ 'label.input.externalid' | translate }}</label>
                    <div class="col-sm-3">
                      <input ng-model="formData.externalId" type="text" name="externalid" id="externalId" [(ngModel)]="formData.externalId" class="form-control" />
                    </div>
                  </div>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input ng-model="formData.name" type="text" id="name" name="name" [(ngModel)]="formData.name" class="form-control" required />
                    </div>
                    <div class="col-sm-2">
                      <mifos-form-validate [control]="f.controls['name']" [submitted]="attempted()" />
                    </div>
                    <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.submittedon' | translate }}:</label>
                    <div class="col-sm-3">
                      <input ng-model="first.submitondate" id="submittedon" type="text" name="submittedon" mifosDatePop [(ngModel)]="first.submitondate" [minDate]="min2000"
                        [maxDate]="restrictDate" class="form-control" />
                    </div>
                  </div>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2" for="staffId">{{ 'label.input.staff' | translate }}</label>
                    <div class="col-sm-3">
                      <select ng-model="formData.staffId" mifosNgOptions [compareWith]="eq" chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [(ngModel)]="formData.staffId" class="form-select">
                        <option [ngValue]="null">{{ 'label.menu.selectone' | translate }}</option>
                        @for (staff of staffs(); track staff.id) {
                          <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                        }
                      </select>
                    </div>
                  </div>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2" for="active">{{ 'label.input.active' | translate }}</label>
                    <div class="col-sm-1">
                      <input ng-model="formData.active" type="checkbox" id="active" [name]="'active'" [(ngModel)]="formData.active" (ngModelChange)="choice.set($event ? 1 : 0)" />
                    </div>
                    @if (choice() === 1) {
                      <label class="col-form-label text-sm-end col-sm-2 offset-md-4">{{ 'label.input.activationdate' | translate }}<span class="required">*</span></label>
                      <div class="col-sm-3">
                        <input id="activationDate" type="text" [attr.name]="'activationDate'" [name]="'activationDate'" mifosDatePop [(ngModel)]="first.date" [minDate]="min2000"
                          [maxDate]="restrictDate" class="form-control" />
                      </div>
                    }
                  </div>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2" for="staffId">{{ 'label.input.addclients' | translate }}</label>
                    <div class="col-sm-9 col-md-9">
                      <div class="row">
                        <div class="col-sm-4 col-md-4">
                          <mifos-typeahead #clientBox inputId="clientMembers" inputClass="col-md-4 form-control" labelKey="displayName" [minLength]="2"
                            [source]="clientOptions" (valueChange)="available = $event" (selectItem)="client.set($event)" />
                          <div class="paddedtop10">
                            <p>{{ 'label.heading.clientdetails' | translate }}</p>
                            <table class="table">
                              <tbody><tr>
                                <td width="35%">{{ 'label.heading.name' | translate }}</td>
                                <td width="65%">{{ client()?.displayName }}</td>
                              </tr>
                              <tr>
                                <td>{{ 'label.heading.id' | translate }}</td>
                                <td valign="top">{{ client()?.id }}</td>
                              </tr>
                              <tr>
                                <td>{{ 'label.heading.office' | translate }}</td>
                                <td>{{ client()?.officeName }}</td>
                              </tr></tbody>
                            </table>
                          </div>
                        </div>
                        <div class="col-sm-1 col-md-1">
                          <button type="button" class="btn angled-btn btn-primary" (click)="add()" [ngbTooltip]="'label.button.add' | translate">
                            {{ 'label.button.add' | translate }}
                            <i class="fa fa-angle-double-right"></i>
                          </button>
                        </div>
                        <div class="col-sm-5 col-md-5">
                          @for (c of addedClients(); track $index) {
                            <div class="paddedbottom row mx-0">
                              <div class="col-sm-10 col-md-10">
                                <input disabled="" class="form-control input-xxlarge" [attr.placeholder]="c.displayName" type="text" />
                              </div>
                              <div class="col-sm-2 col-md-2">
                                <button type="button" class="btn angled-btn btn-primary" (click)="sub(c.id)"><i class="fa fa-times"></i></button>
                              </div>
                            </div>
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="offset-md-5" [class.ng-hide]="(datatables()?.length ?? 0) > 0">
                    <a id="cancel" [attr.href]="cancel()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                    <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_GROUP'" (click)="wzNext($event)">
                      {{ 'label.button.save' | translate }}
                    </button>
                  </div>
                  <hr />
                  <button type="button" [class.ng-hide]="!((datatables()?.length ?? 0) > 0)" class="btn btn-outline-secondary float-start" (click)="previous()">
                    <i class="fa fa-arrow-left"></i>&nbsp;&nbsp;Previous
                  </button>
                  <button type="button" [class.ng-hide]="!((datatables()?.length ?? 0) > 0)" class="btn btn-outline-secondary float-end" (click)="wzNext($event)">
                    Next&nbsp;&nbsp;<i class="fa fa-arrow-right"></i>
                  </button>
                </fieldset>
              </form>
            </div>
            @for (datatable of datatables() ?? []; track $index; let di = $index) {
              <div class="step" id="dynamicSteps" [class.current]="steps()[di + 1]?.selected" [class.done]="steps()[di + 1]?.completed"
                [class.ng-hide]="!steps()[di + 1]?.selected">
                <form ngNativeValidate name="Datatables" (ngSubmit)="submit()">
                  <fieldset>
                    <mifos-api-validate />
                    <hr />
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
                              <input type="text" mifosDatePop [name]="'dd' + di + '_' + ci" [(ngModel)]="dateTimeOf(di, columnHeader.columnName).date" class="form-control col-auto px-0" />
                            </div>
                            <div class="row mb-3">
                              <input type="time" placeholder="HH:MM:SS" [name]="'dt' + di + '_' + ci" [(ngModel)]="dateTimeOf(di, columnHeader.columnName).time"
                                class="form-control col-auto px-0" />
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
                    <hr />
                    <div class="offset-md-5">
                      <a id="cancel" [attr.href]="cancel()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                      <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_GROUP'" (click)="wzNext($event)">
                        {{ 'label.button.save' | translate }}
                      </button>
                    </div>
                  </fieldset>
                </form>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class GroupCreateComponent implements OnInit {
  readonly centerId = input<string | null>(null);
  readonly officeId = input<string | null>(null);
  /** `?groupId=` is read by the original for the staff default (it never applies on these routes). */
  readonly groupId = input<string | null>(null);

  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly fieldType = fieldType;
  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;

  readonly offices = signal<any[]>([]);
  readonly staffs = signal<any[]>([]);
  readonly forceOffice = signal<any | null>(null);
  readonly datatables = signal<any[] | undefined>(undefined);
  readonly addedClients = signal<{ id: unknown; displayName: unknown }[]>([]);
  readonly client = signal<any>(null);
  readonly choice = signal(0);
  readonly attempted = signal(false);
  readonly steps = signal<WizardStep[]>([{ title: '', selected: true, completed: false, danger: false }]);
  readonly cancel = computed(() => (this.centerId() ? '#/viewcenter/' + this.centerId() : '#/groups'));

  readonly clientBox = viewChild<TypeaheadComponent>('clientBox');
  formData: any = { clientMembers: [], datatables: [] };
  first: any = { submitondate: new Date(), date: new Date() };
  available: any = undefined;
  dt: DatatableEntry[] = [];

  readonly clientOptions = (value: string): Promise<unknown[]> =>
    firstValueFrom(
      this.api.get(['clients'], { displayName: value, orderBy: 'displayName', officeId: this.formData.officeId, sortOrder: 'ASC', orphansOnly: true }),
    ).then((data: any) => data.pageItems ?? []);

  ngOnInit(): void {
    const query: Record<string, string | boolean> = { orderBy: 'name', sortOrder: 'ASC', staffInSelectedOfficeOnly: true };
    if (this.centerId()) {
      query['centerId'] = this.centerId()!;
    }
    this.api.get(['groups', 'template'], query).pipe(quiet()).subscribe((data: any) => {
      this.offices.set(data.officeOptions ?? []);
      this.staffs.set(data.staffOptions ?? []);
      if (data.datatables !== undefined) {
        const tables = data.datatables ?? [];
        tables.forEach((t: any) => updateColumnHeaders(t.columnHeaderData));
        this.dt = initDatatableModels(tables, this.fmt.locale());
        this.datatables.set(tables);
        this.steps.update((s) => [...s, ...tables.map((t: any) => ({ title: t.registeredTableName, selected: false, completed: false, danger: false }))]);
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
    });
  }

  dateTimeOf(index: number, column: string): { date?: unknown; time?: unknown } {
    return (this.dt[index].formDat.data[column] ??= {}) as { date?: unknown; time?: unknown };
  }

  changeOffice(officeId: unknown): void {
    this.addedClients.set([]);
    this.available = [];
    this.api.get(['groups', 'template'], { staffInSelectedOfficeOnly: true, officeId: officeId as number }).pipe(quiet()).subscribe((data: any) => this.staffs.set(data.staffOptions ?? []));
  }

  add(): void {
    // eslint-disable-next-line eqeqeq
    if (this.available != '') {
      this.addedClients.update((list) => [...list, { id: this.available?.id, displayName: this.available?.displayName }]);
    }
  }

  sub(id: unknown): void {
    this.addedClients.update((list) => {
      // eslint-disable-next-line eqeqeq
      const index = list.findIndex((c) => c.id == id);
      return index >= 0 ? list.filter((_, i) => i !== index) : list;
    });
  }

  /** `wz-next`: prevents the native submit; on the last step finishes the wizard (`on-finish="submit()"`). */
  wzNext(event: Event): void {
    event.preventDefault();
    const steps = this.steps();
    const index = steps.findIndex((s) => s.selected);
    if (index === steps.length - 1) {
      this.steps.update((s) => s.map((x, i) => (i === index ? { ...x, completed: true } : x)));
      this.submit();
      return;
    }
    this.steps.update((s) => s.map((x, i) => ({ ...x, completed: i === index ? true : x.completed, selected: i === index + 1 })));
  }

  previous(): void {
    const index = this.steps().findIndex((s) => s.selected);
    if (index > 0) {
      this.steps.update((s) => s.map((x, i) => ({ ...x, selected: i === index - 1 })));
    }
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.submit();
  }

  submit(): void {
    const body = this.formData;
    this.addedClients().forEach((c, i) => (body.clientMembers[i] = c.id));
    if (body.active) {
      body.activationDate = this.fmt.date(this.first.date);
    }
    if (this.centerId()) {
      body.centerId = this.centerId();
    }
    if (this.officeId()) {
      body.officeId = this.officeId();
    }
    if (this.first.submitondate) {
      body.submittedOnDate = this.fmt.date(this.first.submitondate);
    }
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.active = body.active || false;
    const tables = this.datatables();
    if (tables && tables.length > 0) {
      body.datatables = buildDatatablesPayload(tables, this.dt, this.fmt);
    } else {
      delete body.datatables;
    }
    this.api.post(['groups'], body).subscribe({
      next: (data: any) => this.nav.go('/viewgroup/' + data.resourceId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/membermanage/:id` (S5-R035). Port of views/groups/membermanage.html + MemberManageController.js: search
 * orphan clients of the group's office (typeahead, 3 characters), Add (POST `?command=associateClients`), the member
 * list with remove + confirmation (POST `?command=disassociateClients`). Also used inside the edit-group page, as the
 * original nests this controller there.
 */
@Component({
  selector: 'mifos-group-members',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [FormsModule,TranslatePipe, ApiValidateComponent, TypeaheadComponent],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + (group()?.id ?? '')">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.managemembers' | translate }}</li>
      </ul>
      <ng-template #deleteTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.delete' | translate }}</h3>
        </div>
        <div class="modal-body ">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="confirmRemove()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.associatenewmembers' | translate }}</h4>
          </div>
          <br />
          <form ngNativeValidate name="managemembers" (submit)="$event.preventDefault()">
            <fieldset class="row mx-0">
              <div class="row px-0">
                <div class="col-md-7">
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-4">{{ 'label.input.searchformember' | translate }}</label>
                    <div class="col-sm-4 col-md-4">
                      <mifos-typeahead #box inputId="members" inputClass="col-md-4 form-control" labelKey="displayName" [minLength]="3" [source]="clientOptions"
                        (valueChange)="available.set($event)" (selectItem)="client.set($event)" />
                    </div>
                    <div class="col-sm-1 col-md-1">
                      <button [class.ng-hide]="!available()" type="button" class="btn angled-btn btn-primary" (click)="add()">
                        {{ 'label.button.add' | translate }}
                        <i class="fa fa-double-angle-right"></i>
                      </button>
                    </div>
                  </div>
                  <div class="row mb-3">
                    <div [class.ng-hide]="!available()" class="col-md-6 offset-md-1">
                      <p>{{ 'label.heading.groupdetails' | translate }}</p>
                      <table class="table">
                        <tbody><tr>
                          <td>{{ 'label.heading.name' | translate }}</td>
                          <td>{{ client()?.displayName }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.id' | translate }}</td>
                          <td valign="top">{{ client()?.id }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.office' | translate }}</td>
                          <td>{{ client()?.officeName }}</td>
                        </tr></tbody>
                      </table>
                    </div>
                  </div>
                </div>
                <div class="col-md-5">
                  <legend>{{ 'label.heading.groupmembers' | translate }}</legend>
                  @for (members of allMembers(); track $index; let i = $index) {
                    <div class="row mb-3">
                      <div class="col-sm-6 col-md-6">
                        <input disabled="" class="form-control input-xxlarge" [attr.placeholder]="members.displayName + ' (Id: ' + members.id + ')'" type="text" />
                      </div>
                      <div class="col-sm-2 col-md-2">
                        <button type="button" class="btn angled-btn btn-primary " (click)="remove(i, members.id)">
                          <i class="fa fa-times"></i>
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
              <div class="col-sm-3 offset-md-5">
                <br />
                <a id="cancel" [attr.href]="'#/viewgroup/' + (group()?.id ?? '')" class="btn btn-outline-secondary"
                  ><i class="fa fa-double-angle-left"></i> {{ 'label.button.back' | translate }}</a
                >
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class GroupMembersComponent implements OnInit {
  readonly groupId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  readonly group = signal<any>(null);
  readonly allMembers = signal<any[]>([]);
  readonly available = signal<any>(undefined);
  readonly client = signal<any>(null);
  readonly box = viewChild<TypeaheadComponent>('box');
  readonly deleteTpl = viewChild.required<TemplateRef<unknown>>('deleteTpl');
  private target: { index: number; id: unknown } | null = null;
  private ref: NgbModalRef | null = null;

  readonly clientOptions = (value: string): Promise<unknown[]> =>
    firstValueFrom(
      this.api.get(['clients'], { displayName: value, orderBy: 'displayName', officeId: this.group()?.officeId, sortOrder: 'ASC', orphansOnly: true }),
    ).then((data: any) => data.pageItems ?? []);

  ngOnInit(): void {
    this.api.get(['groups', this.groupId()], { associations: 'clientMembers', template: 'true' }).pipe(quiet()).subscribe((data: any) => {
      this.group.set(data);
      if (data.clientMembers) {
        this.allMembers.set(data.clientMembers);
      }
    });
  }

  add(): void {
    const chosen = this.available();
    // eslint-disable-next-line eqeqeq
    if (chosen == '' || !chosen) {
      return;
    }
    this.api.post(['groups', this.groupId()], { clientMembers: [chosen.id] }, { command: 'associateClients' }).subscribe({
      next: () => {
        this.allMembers.update((list) => [...list, { id: chosen.id, displayName: chosen.displayName }]);
        this.available.set('');
        this.box()?.setText('');
      },
      error: () => undefined,
    });
  }

  remove(index: number, id: unknown): void {
    this.target = { index, id };
    this.ref = this.modals.open(this.deleteTpl(), legacyModalOptions({ injector: this.injector }));
    this.ref.result.catch(() => undefined);
  }

  confirmRemove(): void {
    const target = this.target;
    if (!target) {
      return;
    }
    this.api.post(['groups', this.groupId()], { clientMembers: [target.id] }, { command: 'disassociateClients' }).subscribe({
      next: () => {
        this.allMembers.update((list) => list.filter((_, i) => i !== target.index));
        this.ref?.close('activate');
      },
      error: () => undefined,
    });
  }
}

/**
 * Route `#/editgroup/:id` (S5-R028). Port of views/groups/editgroup.html + EditGroupController.js (with the nested
 * MemberManageController that supplies the breadcrumb): `?managecode=1` edits name/staff/external id/dates (PUT),
 * `?managecode=2` activates (POST `?command=activate`) after the ACTIVATE entity datatable steps, if any.
 */
@Component({
  selector: 'mifos-group-edit',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, FormValidateComponent, HasPermissionDirective, PrettifyDataTableColumnPipe],
  template: `
    <div class="content-container">
      <div class="content-container">
        <ul class="breadcrumb">
          <li class="breadcrumb-item"><a href="#/groups">{{ 'label.anchor.groups' | translate }}</a></li>
          <li class="breadcrumb-item"><a [attr.href]="'#/viewgroup/' + (memberGroup()?.id ?? '')">{{ 'label.anchor.viewgroup' | translate }}</a></li>
        </ul>
        <div class="wiz-container">
          <div class="row ">
            <div class="col-md-12 ">
              <h3 [class.ng-hide]="steps().length > 1">{{ 'label.heading.details' | translate }}</h3>
              <ul class="progress-indicator" [class.ng-hide]="!(steps().length > 1)">
                @for (s of steps(); track $index; let i = $index) {
                  <li
                    [class.progress-current]="s.selected"
                    [class.progress-todo]="!s.completed && !s.selected"
                    [class.progress-done]="s.completed && !s.selected"
                    [class.progress-danger]="s.danger && !s.selected"
                  >
                    <span class="bubble"></span><i class="fa fa-check" [class.ng-hide]="!(s.completed && !s.selected)"></i
                    ><i class="fa fa-repeat" [class.ng-hide]="!s.selected"></i
                    ><i class="fa fa-times" [class.ng-hide]="!(s.danger && !s.selected)"></i>{{ i === 0 ? ('label.heading.details' | translate) : s.title }}
                  </li>
                }
              </ul>
            </div>
          </div>
          <div class="row ">
            <div class="steps col-md-12">
              <div class="card card-body mb-4">
                <div class="step" [class.current]="steps()[0].selected" [class.done]="steps()[0].completed" [class.ng-hide]="!steps()[0].selected">
                  <div [class.ng-hide]="managecode() != '1'">
                    <form #f="ngForm" name="editgroupform" novalidate="" (ngSubmit)="updateGroup()">
                      <fieldset>
                        <mifos-api-validate />
                        <legend>{{ 'label.heading.editgroup' | translate }}</legend>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
                          <div class="col-sm-3">
                            <input ng-model="formData.name" type="text" id="name" name="name" [attr.placeholder]="editGroup()?.name" [(ngModel)]="formData.name" class="form-control" required />
                          </div>
                          <div class="col-sm-3">
                            <mifos-form-validate [control]="f.controls['name']" [submitted]="f.submitted" />
                          </div>
                        </div>
                        <div class="row mb-3 info">
                          <label class="col-form-label text-sm-end col-sm-2" for="staffId">{{ 'label.input.staff' | translate }}</label>
                          <div class="col-sm-3">
                            <select ng-model="formData.staffId" mifosNgOptions [compareWith]="eq" chosen="editGroup().staffOptions" [mifosChosen]="editGroup()?.staffOptions" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [(ngModel)]="formData.staffId" class="form-select">
                              <option [ngValue]="null">{{ 'label.menu.selectstaff' | translate }}</option>
                              @for (staff of editGroup()?.staffOptions ?? []; track staff.id) {
                                <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                              }
                            </select>
                          </div>
                        </div>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="externalid">{{ 'label.input.externalid' | translate }}</label>
                          <div class="col-sm-3">
                            <input ng-model="formData.externalId" type="text" id="externalId" [attr.name]="'externalId'" [name]="'externalId'" [(ngModel)]="formData.externalId" class="form-control" />
                          </div>
                        </div>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.submittedon' | translate }}:</label>
                          <div class="col-sm-3">
                            <input ng-model="first.submitondate" id="submittedon" type="text" name="submittedon" mifosDatePop [(ngModel)]="first.submitondate" [minDate]="min2000"
                              [maxDate]="restrictDate" class="form-control" />
                          </div>
                        </div>
                        <div [class.ng-hide]="editGroup()?.status?.value === 'Pending'">
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.activationdate' | translate }}<span class="required">*</span></label>
                            <div class="col-sm-3">
                              <input ng-model="first.date" type="text" mifosDatePop name="activation" [(ngModel)]="first.date" [minDate]="min2000" [maxDate]="restrictDate" class="form-control"
                                readonly />
                            </div>
                          </div>
                        </div>
                        <div class="offset-md-3">
                          <a [attr.href]="'#/viewgroup/' + (editGroup()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                          <button type="submit" class="btn btn-primary" [mifosHasPermission]="'UPDATE_GROUP'">{{ 'label.button.save' | translate }}</button>
                        </div>
                      </fieldset>
                    </form>
                  </div>
                  <div [class.ng-hide]="managecode() != '2'">
                    <legend>{{ 'label.heading.activate.group' | translate }}</legend>
                    <form ngNativeValidate class="card card-body mb-4" (submit)="$event.preventDefault()">
                      <div class="row mb-3">
                        <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.enteractivationdate' | translate }}<span class="required">*</span></label>
                        <div class="col-sm-3">
                          <input ng-model="first.date" id="activationDate" type="text" mifosDatePop [attr.name]="'activationDate'" [name]="'activationDate'" [(ngModel)]="first.date" [minDate]="mindate()"
                            [maxDate]="restrictDate" required class="form-control" />
                        </div>
                      </div>
                      <div class="row mb-3">
                        <button id="save1" type="button" class="btn btn-primary float-end col-auto ms-auto" [class.ng-hide]="!isEntityDatatables()" (click)="next()">
                          {{ 'label.button.proceed' | translate }}
                        </button>
                        <div class="col-sm-3 offset-md-2" [class.ng-hide]="isEntityDatatables()">
                          <a id="cancel" [attr.href]="'#/viewgroup/' + (editGroup()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                          <button id="save" type="button" class="btn btn-primary" (click)="next()">
                            <i class="fa fa-check-sign " [mifosHasPermission]="'ACTIVATE_GROUP'"></i>{{ 'label.button.activate' | translate }}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
                @for (datatable of datatables(); track $index; let di = $index, last = $last) {
                  <div class="step" [class.current]="steps()[di + 1]?.selected" [class.done]="steps()[di + 1]?.completed" [class.ng-hide]="!steps()[di + 1]?.selected">
                    <div class="card-content">
                      <form ngNativeValidate (submit)="$event.preventDefault()">
                        <div [class.ng-hide]="!(submittedDatatables().length > 0)" class="alert alert-success" role="alert">
                          @for (table of submittedDatatables(); track $index) {
                            <span><i class="fa fa-check"></i>Entry in \` {{ table }} \` has been made successfully. If the inputs are changed, the datatable entries will be updated.<br /></span>
                          }
                        </div>
                        <mifos-api-validate />
                        <fieldset>
                          @for (columnHeader of datatable.columnHeaders; track $index; let ci = $index) {
                            <div class="form-group">
                              <label class="control-label col-sm-3"
                                >{{ columnHeader.columnName | prettifyDataTableColumn }}
                                <span [class.ng-hide]="columnHeader.isColumnNullable" class="required">*</span>
                              </label>
                              <div class="col-sm-3">
                                <input [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'TEXT'" type="text" [name]="'t' + di + '_' + ci"
                                  [(ngModel)]="entityData[di].data[columnHeader.columnName]" class="form-control" />
                                <input [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'DATE'" type="text" mifosDatePop [name]="'d' + di + '_' + ci"
                                  [(ngModel)]="unsent[di + '_' + ci]" class="form-control" />
                                <div [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'DATETIME'" class="form-inline">
                                  <div class="form-group">
                                    <input type="text" mifosDatePop [name]="'dd' + di + '_' + ci" [(ngModel)]="unsent[di + '_' + ci + 'd']" class="form-control" />
                                  </div>
                                  <div class="form-group">
                                    <input type="time" placeholder="HH:MM:SS" [name]="'dt' + di + '_' + ci" [(ngModel)]="unsent[di + '_' + ci + 't']" class="form-control" />
                                  </div>
                                </div>
                                <div [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'BOOLEAN'">
                                  <label class="radio-inline">
                                    <input type="radio" [name]="'b' + di + '_' + ci" [(ngModel)]="entityData[di].data[columnHeader.columnName]" value="true" />
                                    {{ 'label.input.true' | translate }}
                                  </label>
                                  <label class="radio-inline">
                                    <input type="radio" [name]="'b' + di + '_' + ci" [(ngModel)]="entityData[di].data[columnHeader.columnName]" value="false" />
                                    {{ 'label.input.false' | translate }}
                                  </label>
                                </div>
                                <span>
                                  @if (columnHeader.columnDisplayType === 'CODELOOKUP') {
                                    <select mifosNgOptions [compareWith]="eq" [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'SELECT'" [name]="'s' + di + '_' + ci"
                                      [(ngModel)]="entityData[di].data[columnHeader.columnName]" class="form-control">
                                      <option [ngValue]="null">{{ 'label.selectone' | translate }}</option>
                                      @for (v of columnHeader.columnValues; track $index) {
                                        <option [ngValue]="v.id">{{ v.value }}</option>
                                      }
                                    </select>
                                  }
                                  @if (columnHeader.columnDisplayType === 'CODEVALUE') {
                                    <select mifosNgOptions [compareWith]="eq" [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'SELECT'" [name]="'s' + di + '_' + ci"
                                      [(ngModel)]="entityData[di].data[columnHeader.columnName]" class="form-control">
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
                            <div class="pull-right">
                              <button id="save4" type="submit" class="btn btn-primary" (click)="next()">{{ 'label.button.proceed' | translate }}</button>
                            </div>
                          }
                          @if (last) {
                            <div class="col-md-offset-5">
                              <a id="cancel" [attr.href]="'#/viewgroup/' + (editGroup()?.id ?? '')" class="btn btn-default">{{ 'label.button.cancel' | translate }}</a>
                              <button id="save" type="button" class="btn btn-primary" (click)="next()">
                                <i class="fa fa-check-sign " [mifosHasPermission]="'ACTIVATE_GROUP'"></i>{{ 'label.button.activate' | translate }}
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
      </div>
    </div>
  `,
})
export class GroupEditComponent implements OnInit {
  readonly groupId = input.required<string>();
  readonly managecode = input<string | null>(null);
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly eq = eq;
  readonly fieldType = fieldType;
  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;
  readonly editGroup = signal<any>(null);
  /** The nested MemberManageController's group (breadcrumb link). */
  readonly memberGroup = signal<any>(null);
  readonly mindate = signal<Date | null>(null);
  readonly datatables = signal<any[]>([]);
  readonly isEntityDatatables = signal(false);
  readonly submittedDatatables = signal<string[]>([]);
  readonly steps = signal<WizardStep[]>([{ title: '', selected: true, completed: false, danger: false }]);
  formData: any = {};
  first: any = {};
  entityData: { data: Record<string, unknown> }[] = [];
  unsent: Record<string, unknown> = {};
  private submitStatus: ('save' | 'update')[] = [];
  private checksLoaded = false;

  ngOnInit(): void {
    const id = this.groupId();
    this.requestEntities('m_group', 'ACTIVATE');
    this.api.get(['groups', id], { associations: 'clientMembers', template: 'true', staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
      this.editGroup.set(data);
      this.formData = { name: data.name, externalId: data.externalId, staffId: data.staffId };
      if (data.activationDate) {
        this.first.date = this.fmt.editDate(data.activationDate);
      }
    });
    this.api.get(['groups', id]).pipe(quiet()).subscribe((data: any) => {
      if (data.timeline?.submittedOnDate) {
        const d = new Date(String(data.timeline.submittedOnDate));
        this.mindate.set(isNaN(d.getTime()) ? null : d);
        this.first.submitondate = this.fmt.editDate(data.timeline.submittedOnDate);
      }
    });
    // Nested MemberManageController.
    this.api.get(['groups', id], { associations: 'clientMembers', template: 'true' }).pipe(quiet()).subscribe((data: any) => this.memberGroup.set(data));
  }

  private requestEntities(entity: string, status: string): void {
    this.api.get(['entityDatatableChecks'], { limit: -1 }).pipe(quiet()).subscribe((response: any) => {
      this.checksLoaded = true;
      const names = (response.pageItems ?? []).filter((d: any) => d.entity === entity && d.status?.value === status).map((d: any) => d.datatableName);
      for (const name of names) {
        this.api.get(['datatables', name, this.groupId()], { genericResultSet: 'true' }).pipe(quiet()).subscribe((data: any) => {
          data.registeredTableName = name;
          updateColumnHeaders(data.columnHeaders);
          if (data.data.length === 0) {
            const k = this.datatables().length;
            const entry: { data: Record<string, unknown> } = { data: {} };
            for (const header of data.columnHeaders) {
              entry.data[header.columnName] = '';
            }
            this.entityData[k] = entry;
            this.submitStatus[k] = 'save';
            this.datatables.update((t) => [...t, data]);
            this.steps.update((s) => [...s, { title: name, selected: false, completed: false, danger: false }]);
            this.isEntityDatatables.set(true);
          }
        });
      }
    });
  }

  updateGroup(): void {
    const body = this.formData;
    body.submittedOnDate = this.fmt.date(this.first.submitondate);
    body.activationDate = this.fmt.date(this.first.date);
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    this.api.put(['groups', this.groupId()], body).subscribe({
      next: () => this.nav.go('/viewgroup/' + this.groupId()),
      error: () => undefined,
    });
  }

  next(): void {
    const steps = this.steps();
    const index = steps.findIndex((s) => s.selected);
    if (index === steps.length - 1) {
      this.steps.update((s) => s.map((x, i) => (i === index ? { ...x, completed: true } : x)));
      this.submitDatatable();
      return;
    }
    this.steps.update((s) => s.map((x, i) => ({ ...x, completed: i === index ? true : x.completed, selected: i === index + 1 })));
  }

  private submitDatatable(): void {
    const tables = this.datatables();
    if (!this.checksLoaded || tables.length === 0) {
      this.activate();
      return;
    }
    const run = (cnt: number): void => {
      if (cnt >= this.entityData.length) {
        this.activate();
        return;
      }
      const entry = this.entityData[cnt];
      Object.assign(entry.data, { dateFormat: this.fmt.df(), locale: this.fmt.locale() });
      const path = ['datatables', tables[cnt].registeredTableName, this.groupId()];
      const request = this.submitStatus[cnt] === 'save' ? this.api.post(path, entry.data, { genericResultSet: 'true' }) : this.api.put(path, entry.data, { genericResultSet: 'true' });
      request.subscribe({
        next: () => {
          this.submitStatus[cnt] = 'update';
          this.submittedDatatables.update((names) => [...names, tables[cnt].registeredTableName]);
          run(cnt + 1);
        },
        error: () => undefined,
      });
    };
    run(0);
  }

  private activate(): void {
    const body = { activationDate: this.fmt.date(this.first.date), locale: this.fmt.locale(), dateFormat: this.fmt.df() };
    this.api.post(['groups', this.groupId()], body, { command: 'activate' }).subscribe({
      next: () => this.nav.go('/viewgroup/' + this.groupId()),
      error: () => undefined,
    });
  }
}
