import { ChangeDetectionStrategy, Component, ElementRef, Injector, OnInit, TemplateRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { currentApiConfig } from '../../core/api-config';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { DateFormatPipe, PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { DataTableView, toDataTableView } from '../offices/office-view.component';
import { StatusLookupPipe, useLegacyFormat } from '../organization/org-shared';
import { MIN_2000 } from './client-form.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngOrderBy } from './s5-shared';
import { DropdownDirective, DropdownToggleDirective, TypeaheadComponent } from './s5-ui';
import { legacyModalOptions } from '../../shared/legacy-modal';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

// eslint-disable-next-line eqeqeq
const eq = (a: unknown, b: unknown): boolean => a == b;

/**
 * Route `#/viewcenter/:id` (S5-R038). Port of views/centers/viewcenter.html + ViewCenterController.js: header, action
 * buttons and "More" menu, member groups, next-meeting panel, savings overview, details/summary, the General / Notes /
 * datatable tabs (no persisted tab), and the Staff Assignment History report frame.
 */
@Component({
  selector: 'mifos-center-view',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [
    FormsModule,
    TranslatePipe,
    NgbTooltip,
    ApiValidateComponent,
    HasPermissionDirective,
    DateFormatPipe,
    PrettifyDataTableColumnPipe,
    StatusLookupPipe,
    DropdownDirective,
    DropdownToggleDirective,
  ],
  template: `
    <div class="content-container">
      @let c = center();
      <ul class="breadcrumb">
        <li class="breadcrumb-item">
          <a [attr.href]="'#/viewoffice/' + (c.officeId ?? '')">
            {{ c.officeName }}
          </a>
        </li>
        <li class="breadcrumb-item">{{ c.name }}</li>
      </ul>
      <ng-template #deleteTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.delete' | translate }}</h3>
        </div>
        <div class="modal-body ">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="confirmDelete()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #unassignTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.unassignstaff' | translate }}</h3>
        </div>
        <div class="modal-body ">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="confirmUnassign()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4 class="client-title">
              <i class="fa fa-circle {{ c.status?.code | statusLookup }}"> </i>
              <i class="fa fa-map-marker"></i>
              <strong>{{ c.name }} </strong>
              <small>
                <i class="fa fa-barcode"></i>
                {{ 'label.heading.accnum' | translate }}: {{ c.accountNo }} |
                <i class="fa fa-building"></i>
                {{ 'label.heading.office' | translate }}: "{{ c.officeName }}"
              </small>
            </h4>
          </div>
          <br />
          <div class="overflowhidden marginbottom0 scrollable">
            <ul class="nav nav-tabs">
              <li class="uib-tab nav-item" [class.active]="active() === 0">
                <a href="" class="nav-link" (click)="select(0, $event)" [class.active]="active() === 0">{{ 'label.heading.general' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === 1" [mifosHasPermission]="'READ_GROUPNOTE'">
                <a href="" class="nav-link" (click)="select(1, $event)" [class.active]="active() === 1">{{ 'label.heading.notes' | translate }}</a>
              </li>
              @for (t of centerdatatables(); track $index; let i = $index) {
                <li class="uib-tab nav-item" [class.active]="active() === 2 + i" [mifosHasPermission]="'READ_' + t.registeredTableName">
                  <a href="" class="nav-link" (click)="select(2 + i, $event)" [class.active]="active() === 2 + i">{{ t.registeredTableName }}</a>
                </li>
              }
            </ul>
            <div class="tab-content">
              <div class="tab-pane" [class.active]="active() === 0">
                <div>
                  <div class="" style="margin-top: 25px; margin-bottom: 25px" [class.ng-hide]="c.status?.value === 'Closed'">
                    <div class="btn-group float-end">
                      <a [attr.href]="'#/editcenter/' + (c.id ?? '') + '?managecode=1'" class="btn btn-primary" [class.ng-hide]="c.status?.value === 'Active'"
                        [mifosHasPermission]="'ACTIVATE_CENTER'"><i class="fa fa-check-sign "></i>{{ 'label.button.activate' | translate }}
                      </a>
                      <a [attr.href]="'#/editcenter/' + (c.id ?? '') + '?managecode=2'" class="btn btn-primary" [mifosHasPermission]="'UPDATE_CENTER'"
                        ><i class="fa fa-edit "></i>{{ 'label.button.edit' | translate }}</a
                      >
                      <a [attr.href]="'#/addgroup?centerId=' + (c.id ?? '') + '&officeId=' + (c.officeId ?? '')" class="btn btn-primary" [mifosHasPermission]="'CREATE_GROUP'"
                        ><i class="fa fa-plus"></i>{{ 'addgroup' | translate }}</a
                      >
                      <a [attr.href]="'#/managegroupmembers/' + (c.id ?? '')" class="btn btn-primary" [mifosHasPermission]="'ASSOCIATEGROUPS_CENTER'">
                        <i class="fa fa-edit "></i>{{ 'label.button.managegroups' | translate }}</a
                      >
                      <a [class.ng-hide]="!c.active" [attr.href]="'#/new_group_saving_application/' + (c.id ?? '') + '/center'" [mifosHasPermission]="'CREATE_SAVINGSACCOUNT'"
                        class="btn btn-primary"><i class="fa fa-file "></i>{{ 'label.button.centersavingapplication' | translate }}</a
                      >
                      <span class="btn-group" mifosDropdown>
                        <a class="btn btn-primary" mifosDropdownToggle>
                          {{ 'label.button.more' | translate }}
                          <span class="caret"></span>
                        </a>
                        <ul class="dropdown dropdown-menu-end dropdown-menu">
                          <li>
                            <a [attr.href]="'#/centerattendance?centerId=' + (c.id ?? '') + '&calendarId=' + (meeting()?.id ?? '')" [class.ng-hide]="!c.collectionMeetingCalendar"
                              [mifosHasPermission]="'SAVEORUPDATEATTENDANCE_MEETING'" class="dropdown-item">
                              {{ 'label.button.attendance' | translate }}</a
                            >
                          </li>
                          <li>
                            <a [attr.href]="'#/assignstaff/' + (c.id ?? '') + '/centers'" [class.ng-hide]="c.staffId" [mifosHasPermission]="'ASSIGNSTAFF_GROUP'" class="dropdown-item">{{
                              'label.button.assignstaff' | translate
                            }}</a>
                          </li>
                          <li>
                            <a (click)="openModal(unassignTpl)" [class.ng-hide]="!c.staffId" [mifosHasPermission]="'UNASSIGNSTAFF_GROUP'" class="dropdown-item">{{
                              'label.button.unassignstaff' | translate
                            }}</a>
                          </li>
                          <li>
                            <a (click)="openModal(deleteTpl)" [class.ng-hide]="c.status?.value === 'Active'" [mifosHasPermission]="'DELETE_CENTER'" class="dropdown-item">{{
                              'label.button.delete' | translate
                            }}</a>
                          </li>
                          <li>
                            <a [attr.href]="'#/closecenter/' + (c.id ?? '')" [mifosHasPermission]="'CLOSE_CENTER'" class="dropdown-item">{{ 'label.button.close' | translate }}</a>
                          </li>
                          <li [class.ng-hide]="c.status?.value !== 'Active'">
                            <a [attr.href]="'#/attachmeeting/' + (c.id ?? '') + '/centers'" [class.ng-hide]="c.collectionMeetingCalendar" [mifosHasPermission]="'CREATE_MEETING'" class="dropdown-item">{{
                              'label.button.attachmeeting' | translate
                            }}</a>
                          </li>
                          <li>
                            <a (click)="viewStaffAssignmentHistory()" [mifosHasPermission]="'READ_Staff Assignment History'" class="dropdown-item">{{
                              'label.button.staffassignmenthistory' | translate
                            }}</a>
                          </li>
                        </ul>
                      </span>
                    </div>
                    <br />
                  </div>
                  <div class="row">
                    <div class="col-sm-9 col-md-9 ">
                      <div [class.ng-hide]="c.status?.value !== 'Closed'">
                        <h3>{{ 'label.heading.centerclosed' | translate }}</h3>
                      </div>
                      <div id="center" class="row">
                        <div class="col-md-6">
                          <div class="card border">
                            <div class="card-header">
                              <h3 class="card-title ng-binding">{{ 'label.heading.groups' | translate }}</h3>
                            </div>
                            <div class="card-body">
                              <div class="list-group">
                                @for (group of c.groupMembers ?? []; track $index) {
                                  <a [attr.href]="'#/viewgroup/' + group.id" class="list-group-item list-group-item-action">
                                    <i [ngbTooltip]="group.status?.value" class="fa fa-stop {{ group.status?.code | statusLookup }}"></i> {{ group.name }}
                                  </a>
                                }
                                @if (!c.groupMembers) {
                                  <p class="list-group-item">No Groups added.</p>
                                }
                              </div>
                            </div>
                          </div>
                        </div>
                        <div class="col-md-6 meeting">
                          <div class="alert alert-warning" role="alert">
                            <table>
                              <tbody><tr>
                                <td><strong>{{ 'label.heading.nextmeetingon' | translate }}</strong></td>
                                <td>
                                  <span class="padded-td"
                                    >{{ c.collectionMeetingCalendar?.nextTenRecurringDates?.[0] | dateFormat }}&nbsp;<a
                                      [attr.href]="'#/editcalendar/centers/' + (c.id ?? '') + '/' + (c.collectionMeetingCalendar?.id ?? '')"
                                      [class.ng-hide]="!c.collectionMeetingCalendar" [mifosHasPermission]="'UPDATE_MEETING'"><i class="fa fa-edit "></i
                                    ></a>
                                    <span class="marginleftn7px" [class.ng-hide]="c.collectionMeetingCalendar?.nextTenRecurringDates?.[0]">{{ 'label.unassigned' | translate }}</span></span
                                  >
                                </td>
                              </tr>
                              <tr [class.ng-hide]="!c.collectionMeetingCalendar?.humanReadable">
                                <td><strong>{{ 'label.heading.meetingfrequency' | translate }}</strong></td>
                                <td><span class="padded-td">{{ c.collectionMeetingCalendar?.humanReadable }}</span></td>
                              </tr>
                              <tr [class.ng-hide]="c.status?.value !== 'Closed'">
                                <td><strong>{{ 'label.heading.closedate' | translate }}</strong></td>
                                <td><span class="padded-td">{{ c.timeline?.closedOnDate | dateFormat }}</span></td>
                              </tr></tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                      <div [class.ng-hide]="!accounts()?.savingsAccounts">
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.savingsaccoverview' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm">
                          <thead>
                            <tr class="graybg">
                              <th>{{ 'label.heading.accnum' | translate }}</th>
                              <th>{{ 'label.heading.products' | translate }}</th>
                              <th>{{ 'label.heading.balance' | translate }}</th>
                              <th>{{ 'label.heading.actions' | translate }}</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (s of savings(); track s.id) {
                              <tr class="pointer-main">
                                <td class="pointer" (click)="routeTo(s.id)">
                                  <i [ngbTooltip]="s.status?.value" placement="left" class="fa fa-stop {{ s.status?.code | statusLookup }}"></i> {{ s.accountNo }}
                                </td>
                                <td class="pointer" (click)="routeTo(s.id)">{{ s.productName }}</td>
                                <td class="pointer" (click)="routeTo(s.id)">{{ s.accountBalance }}</td>
                                @if (s.status?.active) {
                                  <td class="pointer">
                                    <a [ngbTooltip]="'label.button.deposit' | translate" [attr.href]="'#/savingaccount/' + s.id + '/deposit'" class="btn btn-sm btn-xs btn-primary ng-binding"
                                      [class.ng-hide]="s.depositType?.id != '100'"><i class="fa fa-arrow-right "></i></a>
                                    <a [ngbTooltip]="'label.button.deposit' | translate" [attr.href]="'#/recurringdepositaccount/' + s.id + '/deposit'"
                                      class="btn btn-sm btn-xs btn-primary ng-binding" [class.ng-hide]="s.depositType?.id != '300'"><i class="fa fa-arrow-right "></i></a>
                                    <a [ngbTooltip]="'label.button.withdraw' | translate" [attr.href]="'#/savingaccount/' + s.id + '/withdrawal'" class="btn btn-sm btn-xs btn-primary ng-binding"
                                      [class.ng-hide]="s.depositType?.id != '100'"><i class="fa fa-arrow-left "></i></a>
                                    <a [ngbTooltip]="'label.button.withdraw' | translate" [attr.href]="'#/recurringdepositaccount/' + s.id + '/withdrawal'"
                                      class="btn btn-sm btn-xs btn-primary ng-binding" [class.ng-hide]="s.depositType?.id != '300'"><i class="fa fa-arrow-left "></i></a>
                                  </td>
                                }
                                @if (s.status?.submittedAndPendingApproval) {
                                  <td class="pointer">
                                    <a [ngbTooltip]="'label.button.approve' | translate" [attr.href]="'#/savingaccount/' + s.id + '/approve'" class="btn btn-sm btn-xs btn-primary ng-binding"
                                      ><i class="fa fa-check"></i></a>
                                  </td>
                                }
                                @if (!s.status?.submittedAndPendingApproval && !s.status?.active) {
                                  <td class="pointer">
                                    <a [ngbTooltip]="'label.button.undoapproval' | translate" [attr.href]="'#/savingaccount/' + s.id + '/undoapproval'"
                                      class="btn btn-sm btn-xs btn-primary ng-binding"><i class="fa fa-undo "></i></a>
                                    <a [ngbTooltip]="'label.button.activate' | translate" [attr.href]="'#/savingaccount/' + s.id + '/activate'" class="btn btn-sm btn-xs btn-primary ng-binding"
                                      ><i class="fa fa-power-off"></i></a>
                                  </td>
                                }
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div class="col-sm-3 col-md-3">
                      <div class="img-thumbnail">
                        <div class="">
                          <h4><strong>{{ c.name }} {{ 'label.heading.details' | translate }}</strong></h4>
                          <table class="table-minified">
                            <tbody><tr [class.ng-hide]="!c.externalId">
                              <th>{{ 'label.input.externalid' | translate }}</th>
                              <td><span class="padded-td">{{ c.externalId }}</span></td>
                            </tr>
                            <tr [class.ng-hide]="!c.activationDate">
                              <th>{{ 'label.heading.activationdate' | translate }}</th>
                              <td><span class="padded-td">{{ c.activationDate | dateFormat }}</span></td>
                            </tr>
                            <tr [class.ng-hide]="!c.staffName">
                              <th>{{ 'label.heading.staff' | translate }}</th>
                              <td><span class="padded-td">{{ c.staffName }}</span></td>
                            </tr></tbody>
                          </table>
                          <h4><strong>{{ 'label.heading.summary' | translate }}</strong></h4>
                          <table class="table-minified">
                            <tbody>@for (row of summaryRows; track row[1]) {
                              <tr>
                                <th>{{ row[0] | translate }}</th>
                                <td><span class="padded-td">{{ summary()?.[row[1]] }}</span></td>
                              </tr>
                            }</tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                  <br />
                </div>
              </div>
              <div class="tab-pane" [class.active]="active() === 1">
                <form ngNativeValidate (submit)="$event.preventDefault()">
                  <div class="mb-3">
                    <div class="row mx-0">
                      <textarea ng-model="formData.note" rows="1" class="form-control marginbottom0px col-auto px-0" id="textarea" name="note" [attr.placeholder]="'label.input.enternote' | translate"
                        [(ngModel)]="note"></textarea>
                      <div class="notewrapper col-md-12">
                        <span class="float-end noteaddbuttonwrapper">
                          <button class="btn btn-primary" type="submit" (click)="saveNote()" [mifosHasPermission]="'CREATE_GROUPNOTE'">{{ 'label.button.add' | translate }}</button>
                        </span>
                      </div>
                    </div>
                  </div>
                </form>
                <div class="">
                  <br />
                  @for (n of sortedNotes(); track $index) {
                    <div>
                      <blockquote>
                        <p>{{ n.note }}</p>
                        {{ n.id }}
                        <small>{{ 'label.createdby' | translate }} :&nbsp;{{ n.createdByUsername }}</small>
                        <small>{{ 'label.createdon' | translate }} :&nbsp;{{ n.createdOn | dateFormat }}</small>
                      </blockquote>
                    </div>
                  }
                </div>
              </div>
              @for (t of centerdatatables(); track $index; let i = $index) {
                <div class="tab-pane" [class.active]="active() === 2 + i">
                  <div [class.ng-hide]="isClosedCenter()" class="btn-group float-end">
                    <a [class.ng-hide]="!dt()?.isData" class="btn btn-danger float-end" (click)="deleteAll(t.registeredTableName, c.id)" [mifosHasPermission]="'DELETE_' + t.registeredTableName"
                      ><i class="fa fa-trash "></i>{{ 'label.button.deleteall' | translate }}</a
                    >
                    <a [class.ng-hide]="!dt()?.showAdd" [attr.href]="'#/makedatatableentry/' + t.registeredTableName + '/' + c.id + '?fromEntity=center'" class="btn btn-primary"
                      [mifosHasPermission]="'CREATE_' + t.registeredTableName"><i class="fa fa-plus "></i>{{ 'label.button.add' | translate }}</a
                    >
                    <a [class.ng-hide]="!dt()?.showEdit" [attr.href]="'#/viewsingledatatableentry/' + t.registeredTableName + '/' + c.id + '?mode=edit'" class="btn btn-primary"
                      [mifosHasPermission]="'UPDATE_' + t.registeredTableName"><i class="fa fa-edit "></i>{{ 'label.button.edit' | translate }}</a
                    >
                  </div>
                  <br />
                  <br />
                  <div [class.ng-hide]="!dt()?.isData">
                    <table class="table" [class.ng-hide]="!dt()?.isMultirow">
                      <thead><tr>
                        @for (column of dt()?.details?.columnHeaders ?? []; track $index) {
                          <th>{{ column.columnName | prettifyDataTableColumn }}</th>
                        }
                      </tr></thead>
                      <tbody>
                        @for (data of dt()?.details?.data ?? []; track $index) {
                          <tr class="pointer-main">
                            @for (row of data.row; track $index) {
                              <td class="pointer" (click)="viewDataTable(t.registeredTableName, data)">{{ row }}</td>
                            }
                          </tr>
                        }
                      </tbody>
                    </table>
                    <table class="table table-bordered" [class.ng-hide]="dt()?.isMultirow">
                      <tbody>@for (value of dt()?.singleRow ?? []; track $index) {
                        <tr>
                          <td class="graybg table-font-nav">{{ value.key | prettifyDataTableColumn }}</td>
                          <td><span class="padded-td">{{ value.value }}</span></td>
                        </tr>
                      }</tbody>
                    </table>
                  </div>
                </div>
              }
            </div>
          </div>
          <div id="printcontent" class="autowidth">
            <span class="float-start">
              @if (reportUrl(); as url) {
                <iframe id="rptLoadingFrame" [src]="url" frameborder="0" width="400%" height="800px"></iframe>
              } @else {
                <iframe id="rptLoadingFrame" frameborder="0" width="400%" height="800px"></iframe>
              }
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CenterViewComponent implements OnInit {
  readonly centerId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly fmt = useLegacyFormat();

  readonly center = signal<any>({});
  readonly meeting = signal<any>(null);
  readonly summary = signal<any>(null);
  readonly accounts = signal<any>(null);
  readonly notes = signal<any[]>([]);
  readonly notesPredicate = signal<string | null>(null);
  readonly centerdatatables = signal<any[]>([]);
  readonly dt = signal<DataTableView | null>(null);
  readonly active = signal(0);
  readonly reportUrl = signal<SafeResourceUrl | null>(null);
  readonly isClosedCenter = computed(() => this.center().status?.value === 'Closed');
  readonly savings = computed(() => ngOrderBy(this.accounts()?.savingsAccounts ?? [], 'productName'));
  readonly sortedNotes = computed(() => (this.notesPredicate() === '-id' ? ngOrderBy(this.notes(), 'id', true) : this.notes()));
  readonly summaryRows = [
    ['label.numofactiveclient', 'activeClients'],
    ['label.numofactivegrouploans', 'activeGroupLoans'],
    ['label.numofactiveclientloans', 'activeClientLoans'],
    ['label.numofactivegroupborrowers', 'activeGroupBorrowers'],
    ['label.numofactiveclientborrowers', 'activeClientBorrowers'],
    ['label.numofactiveoverduegrouploans', 'overdueGroupLoans'],
    ['label.numofactiveoverdueclientloans', 'overdueClientLoans'],
  ];
  note = '';
  private ref: NgbModalRef | null = null;

  ngOnInit(): void {
    const id = this.centerId();
    this.api.get(['centers', id], { associations: 'groupMembers,collectionMeetingCalendar' }).pipe(quiet()).subscribe((data: any) => {
      this.center.set(data);
      if (data.collectionMeetingCalendar) {
        this.meeting.set(data.collectionMeetingCalendar);
      }
    });
    this.api.get<any[]>(['runreports', 'GroupSummaryCounts'], { genericResultSet: 'false', R_groupId: id }).pipe(quiet()).subscribe((d) => this.summary.set(d?.[0] ?? null));
    this.api.get(['centers', id, 'accounts']).pipe(quiet()).subscribe((d) => this.accounts.set(d));
    this.api.get<any[]>(['groups', id, 'notes']).pipe(quiet()).subscribe((d) => this.notes.set(d ?? []));
    this.api.get<any[]>(['datatables'], { apptable: 'm_center' }).pipe(quiet()).subscribe((d) => this.centerdatatables.set(d ?? []));
  }

  select(index: number, event: Event): void {
    event.preventDefault();
    if (this.active() === index) {
      return;
    }
    this.active.set(index);
    if (index >= 2) {
      const table = this.centerdatatables()[index - 2];
      this.api.get(['datatables', table.registeredTableName, this.centerId()], { genericResultSet: 'true' }).pipe(quiet()).subscribe((data: any) => this.dt.set(toDataTableView(data)));
    }
  }

  routeTo(id: unknown): void {
    this.nav.go('/viewsavingaccount/' + id);
  }

  openModal(tpl: TemplateRef<unknown>): void {
    this.ref = this.modals.open(tpl, legacyModalOptions({ injector: this.injector }));
    this.ref.result.catch(() => undefined);
  }

  confirmDelete(): void {
    this.api.delete(['centers', this.centerId()]).subscribe({
      next: () => {
        this.ref?.close('activate');
        this.nav.go('/centers');
      },
      error: () => undefined,
    });
  }

  confirmUnassign(): void {
    this.api.post(['groups', this.centerId()], { staffId: this.center().staffId }, { command: 'unassignStaff' }).subscribe({
      next: () => {
        this.ref?.close('activate');
        this.nav.reload();
      },
      error: () => undefined,
    });
  }

  saveNote(): void {
    const text = this.note;
    this.api.post(['groups', this.centerId(), 'notes'], { note: text }).subscribe({
      next: (data: any) => {
        this.notes.update((list) => [...list, { id: data.resourceId, note: text, createdByUsername: 'test', createdOn: new Date() }]);
        this.note = '';
        this.notesPredicate.set('-id');
      },
      error: () => undefined,
    });
  }

  viewStaffAssignmentHistory(): void {
    const config = currentApiConfig();
    let url =
      config.host +
      this.api.href('runreports', encodeURIComponent('Staff Assignment History')) +
      '?output-type=' +
      encodeURIComponent('HTML') +
      '&tenantIdentifier=' +
      config.tenantId +
      '&locale=' +
      this.fmt.locale();
    url += '&' + encodeURIComponent('R_centerId') + '=' + encodeURIComponent(String(this.center().id));
    this.reportUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
  }

  deleteAll(table: string, entityId: unknown): void {
    this.api.delete(['datatables', table, entityId as string], { genericResultSet: 'true' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  viewDataTable(table: string, data: any): void {
    if (this.dt()?.isMultirow) {
      this.nav.go('/viewdatatableentry/' + table + '/' + this.center().id + '/' + data.row[0]);
    } else {
      this.nav.go('/viewsingledatatableentry/' + table + '/' + this.center().id);
    }
  }
}

/**
 * Route `#/createcenter` (S5-R039). Port of views/centers/createcenter.html + CreateCenterController.js: name, office
 * (first preselected; changing it reloads staff and groups), staff, active + activation date, external id, submitted
 * on, member groups chosen from the office's unassigned groups, POST /centers.
 */
@Component({
  selector: 'mifos-center-create',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, FormValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.createcenter' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.createcenter' | translate }}</h4>
          </div>
          <hr />
          <form #f="ngForm" name="createcenterform" novalidate="" (ngSubmit)="rcSubmit(f)">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <input ng-model="formData.name" type="text" id="name" name="name" [(ngModel)]="formData.name" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  <mifos-form-validate [control]="f.controls['name']" [submitted]="attempted()" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.office' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <select ng-model="formData.officeId" mifosNgOptions chosen="offices" [mifosChosen]="offices()" id="officeId" [attr.name]="'officeId'" [name]="'officeId'" [compareWith]="eq" [(ngModel)]="formData.officeId" (ngModelChange)="changeOffice()" class="form-select">
                    @for (o of offices(); track o.id) {
                      <option [ngValue]="o.id">{{ o.name }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.staff' | translate }}</label>
                <div class="col-sm-3">
                  <select ng-model="formData.staffId" mifosNgOptions chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [compareWith]="eq" [(ngModel)]="formData.staffId" class="form-select">
                    <option [ngValue]="null">{{ 'label.menu.selectstaff' | translate }}</option>
                    @for (s of staffs(); track s.id) {
                      <option [ngValue]="s.id">{{ s.displayName }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="active">{{ 'label.input.active' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.active" type="checkbox" id="active" [name]="'active'" (ngModelChange)="choice.set($event ? 1 : 0)" [(ngModel)]="formData.active" />
                </div>
                @if (choice() === 1) {
                  <div class="row mb-3 px-0">
                    <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.activationdate' | translate }}<span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input id="activationDate" type="text" mifosDatePop [attr.name]="'activationDate'" [name]="'activationDate'" [(ngModel)]="first.date" [minDate]="min2000" [maxDate]="restrictDate"
                        class="form-control" />
                    </div>
                  </div>
                }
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
                  <input ng-model="first.submitondate" id="submittedon" type="text" name="submittedon" mifosDatePop [(ngModel)]="first.submitondate" [minDate]="min2000" [maxDate]="restrictDate"
                    class="form-control" />
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.select.groups' | translate }}:</label>
                <div class="col-sm-9 col-md-9">
                  <div class="row">
                    <div class="col-sm-4 col-md-4">
                      <select ng-model="available" mifosNgOptions chosen="groups" [mifosChosen]="groups()" id="groupMembers" [name]="'groupMembers'" [ngModel]="available()" (ngModelChange)="viewGroup($event)" class="form-select">
                        <option class="displaynone" [ngValue]="null">{{ 'label.menu.selectgroup' | translate }}</option>
                        @for (g of groups(); track g.id) {
                          <option [ngValue]="g">{{ g.name }}</option>
                        }
                      </select>
                      <div class="row">
                        @for (groupMember of addedGroups(); track $index) {
                          <div class="row mx-0 px-0">
                            <div class="col-sm-12 col-md-12 marginbuttontop25px">
                              <input disabled="" class="form-control input-xxlarge" [attr.placeholder]="groupMember.name" type="text" />
                            </div>
                            <div class="col-sm-1 col-md-1"></div>
                          </div>
                        }
                      </div>
                    </div>
                    <div class="col-sm-1 col-md-1">
                      <button [class.ng-hide]="!available()" type="button" class="btn angled-btn btn-primary" (click)="add()"><i class="fa fa-plus"></i></button>
                      @for (groupMember of addedGroups(); track $index) {
                        <button type="button" class="btn angled-btn btn-primary marginbuttontop25px" (click)="sub(groupMember.id)"><i class="fa fa-times"></i></button>
                      }
                    </div>
                    <div class="col-sm-5 col-md-5">
                      <div [class.ng-hide]="!available()">
                        <p>{{ 'label.heading.groupdetails' | translate }}</p>
                        <table class="table">
                          <tbody><tr>
                            <td class="width36">{{ 'label.heading.name' | translate }}</td>
                            <td class="width60">{{ group()?.name }}</td>
                          </tr>
                          <tr>
                            <td>{{ 'label.heading.id' | translate }}</td>
                            <td valign="top">{{ group()?.id }}</td>
                          </tr>
                          <tr>
                            <td>{{ 'label.heading.office' | translate }}</td>
                            <td>{{ group()?.officeName }}</td>
                          </tr></tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="offset-md-2 paddedleft">
                <a id="cancel" href="#/centers" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_CENTER'">{{ 'label.button.save' | translate }}</button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CenterCreateComponent implements OnInit {
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly eq = eq;
  readonly min2000 = MIN_2000;
  readonly restrictDate = new Date();
  readonly offices = signal<any[]>([]);
  readonly staffs = signal<any[]>([]);
  readonly groups = signal<any[]>([]);
  readonly available = signal<any>(null);
  readonly group = signal<any>(null);
  readonly addedGroups = signal<{ id: unknown; name: unknown }[]>([]);
  readonly choice = signal<number | undefined>(undefined);
  readonly attempted = signal(false);
  formData: any = {};
  first: any = { submitondate: new Date(), date: new Date() };

  ngOnInit(): void {
    this.api.get(['centers', 'template'], { staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
      this.offices.set(data.officeOptions ?? []);
      this.staffs.set(data.staffOptions ?? []);
      this.groups.set(data.groupMembersOptions ?? []);
      this.formData.officeId = data.officeOptions?.[0]?.id;
      this.getGroups();
    });
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#name')?.focus());
  }

  private getGroups(): void {
    this.api.get<any[]>(['groups'], { officeId: this.formData.officeId }).pipe(quiet()).subscribe((data) => this.groups.set((data ?? []).filter((g) => !g.centerId)));
  }

  changeOffice(): void {
    this.api.get(['centers', 'template'], { staffInSelectedOfficeOnly: true, officeId: this.formData.officeId }).pipe(quiet()).subscribe((data: any) => this.staffs.set(data.staffOptions ?? []));
    this.getGroups();
  }

  viewGroup(item: any): void {
    this.available.set(item);
    this.group.set(item);
  }

  add(): void {
    const a = this.available();
    // eslint-disable-next-line eqeqeq
    if (a != '') {
      this.addedGroups.update((list) => [...list, { id: a?.id, name: a?.name }]);
    }
  }

  sub(id: unknown): void {
    this.addedGroups.update((list) => {
      // eslint-disable-next-line eqeqeq
      const index = list.findIndex((g) => g.id == id);
      return index >= 0 ? list.filter((_, i) => i !== index) : list;
    });
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    const body = this.formData;
    body.activationDate = this.fmt.date(this.first.date);
    if (this.first.submitondate) {
      body.submittedOnDate = this.fmt.date(this.first.submitondate);
    }
    body.groupMembers = this.addedGroups().map((g) => g.id);
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.active = body.active || false;
    this.api.post(['centers'], body).subscribe({
      next: (data: any) => this.nav.go('/viewcenter/' + data.resourceId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/editcenter/:id` (S5-R040). Port of views/centers/editcenter.html + EditCenterController.js:
 * `?managecode=2` edits name/staff/external id (PUT, activation date sent as today's or the stored date),
 * `?managecode=1` activates (POST `?command=activate`). The activate page's Cancel links to the group view, as in the
 * original.
 */
@Component({
  selector: 'mifos-center-edit',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, FormValidateComponent, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + centerId()">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.editcenter' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.editcenter' | translate }}</h4>
          </div>
          <div>
            @if (managecode() == '2') {
              <form #f="ngForm" name="editcenterform" novalidate="" (submit)="$event.preventDefault()">
                <fieldset>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2" for="name">{{ 'label.input.name' | translate }}<span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input ng-model="formData.name" type="text" id="name" name="name" [attr.placeholder]="edit()?.name" [(ngModel)]="formData.name" class="form-control" required />
                    </div>
                    <div class="col-sm-3">
                      <mifos-form-validate [control]="f.controls['name']" [submitted]="false" />
                    </div>
                  </div>
                  <div class="row mb-3 info">
                    <label class="col-form-label text-sm-end col-sm-2" for="staffId">{{ 'label.input.staff' | translate }}</label>
                    <div class="col-sm-3">
                      <select ng-model="formData.staffId" mifosNgOptions chosen="staffs" [mifosChosen]="staffs()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [compareWith]="eq" [(ngModel)]="formData.staffId" class="form-select">
                        <option [ngValue]="null">{{ 'label.selectstaff' | translate }}</option>
                        @for (s of staffs(); track s.id) {
                          <option [ngValue]="s.id">{{ s.displayName }}</option>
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
                  <div [class.ng-hide]="edit()?.status?.value === 'Pending'" class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.activationdate' | translate }}<span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input ng-model="first.date" id="activationDate" type="text" mifosDatePop [attr.name]="'activationDate'" [name]="'activationDate'" [(ngModel)]="first.date" [minDate]="min2000" [maxDate]="restrictDate"
                        class="form-control" readonly />
                    </div>
                  </div>
                  <div class="offset-md-2 paddedleft120">
                    <a [attr.href]="'#/viewcenter/' + (edit()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                    <button type="button" class="btn btn-primary" (click)="updateGroup()" [mifosHasPermission]="'UPDATE_CENTER'">{{ 'label.button.save' | translate }}</button>
                  </div>
                </fieldset>
              </form>
            }
            @if (managecode() == '1') {
              <form ngNativeValidate (submit)="$event.preventDefault()">
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.enteractivationdate' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input ng-model="first.date" class="form-control" type="text" mifosDatePop [attr.name]="'activationDate'" [name]="'activationDate'" [(ngModel)]="first.date" [minDate]="mindate()" [maxDate]="restrictDate" />
                  </div>
                </div>
                <div class="row mb-3">
                  <div class="col-sm-3 offset-md-2">
                    <a id="cancel" [attr.href]="'#/viewgroup/' + (edit()?.id ?? '')" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
                    <button id="save" type="button" class="btn btn-primary" (click)="activate()" [mifosHasPermission]="'ACTIVATE_CENTER'">
                      <i class="fa fa-check-sign "></i>{{ 'label.button.activate' | translate }}
                    </button>
                  </div>
                </div>
              </form>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CenterEditComponent implements OnInit {
  readonly centerId = input.required<string>();
  readonly managecode = input<string | null>(null);
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly eq = eq;
  readonly min2000 = MIN_2000;
  readonly restrictDate = new Date();
  readonly edit = signal<any>(null);
  readonly staffs = signal<any[]>([]);
  readonly mindate = signal<Date | null>(null);
  formData: any = {};
  first: any = { date: new Date() };

  ngOnInit(): void {
    this.api.get(['centers', this.centerId()], { template: 'true', staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
      this.edit.set(data);
      this.staffs.set(data.staffOptions ?? []);
      this.formData = { name: data.name, externalId: data.externalId, staffId: data.staffId };
      if (data.activationDate) {
        this.first.date = this.fmt.editDate(data.activationDate);
      }
      if (data.timeline?.submittedOnDate) {
        const d = new Date(String(data.timeline.submittedOnDate));
        this.mindate.set(isNaN(d.getTime()) ? null : d);
      }
      setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#name')?.focus());
    });
  }

  updateGroup(): void {
    const body = this.formData;
    body.activationDate = this.fmt.date(this.first.date);
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    this.api.put(['centers', this.centerId()], body).subscribe({
      next: () => this.nav.go('/viewcenter/' + this.centerId()),
      error: () => undefined,
    });
  }

  activate(): void {
    const body = { activationDate: this.fmt.date(this.first.date), locale: this.fmt.locale(), dateFormat: this.fmt.df() };
    this.api.post(['centers', this.centerId()], body, { command: 'activate' }).subscribe({
      next: () => this.nav.go('/viewcenter/' + this.centerId()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/managegroupmembers/:id` (S5-R042). Port of views/centers/managegroupmembers.html +
 * ManageGroupMembersController.js: orphan-group search (the original returns the previous search's results while the
 * new request runs, so suggestions lag one keystroke), associate/disassociate with confirmation.
 */
@Component({
  selector: 'mifos-center-groups',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe, ApiValidateComponent, TypeaheadComponent],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/centers">{{ 'label.anchor.centers' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + centerId()">{{ 'label.anchor.viewcenter' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.managegroups' | translate }}</li>
      </ul>
      <mifos-api-validate />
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
      <div class="card">
        <div class="content">
          <form ngNativeValidate name="managegroupmembers" (submit)="$event.preventDefault()">
            <fieldset class="row mx-0">
              <div class="row px-0">
                <div class="col-md-7">
                  <legend>{{ 'label.heading.associatenewgroups' | translate }}</legend>
                  <div class="row mb-3">
                    <label class="col-form-label text-sm-end col-sm-4">{{ 'label.input.searchforgroup' | translate }}</label>
                    <div class="col-sm-4 col-md-4">
                      <mifos-typeahead #box inputId="expert" inputClass="col-md-4 form-control" labelKey="name" [minLength]="1" [source]="groupsOptions"
                        (valueChange)="available.set($event)" (selectItem)="group.set($event)" />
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
                          <td>{{ group()?.name }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.id' | translate }}</td>
                          <td valign="top">{{ group()?.id }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.office' | translate }}</td>
                          <td>{{ group()?.officeName }}</td>
                        </tr></tbody>
                      </table>
                    </div>
                  </div>
                </div>
                <div class="col-md-5">
                  <legend>{{ 'label.heading.centermembers' | translate }}</legend>
                  @for (g of groups(); track $index; let i = $index) {
                    <div class="row mb-3">
                      <div class="col-sm-6 col-md-6">
                        <input disabled="" class="form-control input-xxlarge" [attr.placeholder]="g.name + ' (Id: ' + g.id + ')'" type="text" />
                      </div>
                      <div class="col-sm-2 col-md-2">
                        <button type="button" class="btn angled-btn btn-primary " (click)="remove(i, g.id)"><i class="fa fa-times"></i></button>
                      </div>
                    </div>
                  }
                </div>
              </div>
              <div class="col-sm-3 offset-md-5">
                <br />
                <a id="cancel" [attr.href]="'#/viewcenter/' + centerId()" class="btn btn-outline-secondary"> <i class="fa fa-double-angle-left"></i>{{ 'label.button.back' | translate }}</a>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CenterGroupsComponent implements OnInit {
  readonly centerId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  readonly groups = signal<any[]>([]);
  readonly available = signal<any>(undefined);
  readonly group = signal<any>(null);
  readonly box = viewChild<TypeaheadComponent>('box');
  readonly deleteTpl = viewChild.required<TemplateRef<unknown>>('deleteTpl');
  private data: any = {};
  private allGroups: unknown[] | undefined = undefined;
  private target: { index: number; id: unknown } | null = null;
  private ref: NgbModalRef | null = null;

  readonly groupsOptions = (value: string): unknown[] => {
    this.api
      .get<any[]>(['groups'], { name: value, orderBy: 'name', sortOrder: 'ASC', orphansOnly: true, officeId: this.data.officeId })
      .subscribe((d) => (this.allGroups = d ?? []));
    return this.allGroups ?? [];
  };

  ngOnInit(): void {
    this.api.get(['centers', this.centerId()], { template: 'true', associations: 'groupMembers' }).pipe(quiet()).subscribe((data: any) => {
      this.data = data;
      this.groups.set(data.groupMembers ?? []);
    });
  }

  add(): void {
    const chosen = this.available();
    // eslint-disable-next-line eqeqeq
    if (!chosen || chosen == '') {
      return;
    }
    this.api.post(['centers', this.centerId()], { groupMembers: [chosen.id] }, { command: 'associateGroups' }).subscribe({
      next: () => {
        this.groups.update((list) => [...list, { id: chosen.id, name: chosen.name }]);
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
    this.api.post(['centers', this.centerId()], { groupMembers: [target.id] }, { command: 'disassociateGroups' }).subscribe({
      next: () => {
        this.groups.update((list) => list.filter((_, i) => i !== target.index));
        this.available.set('');
        this.ref?.close('activate');
      },
      error: () => undefined,
    });
  }
}
