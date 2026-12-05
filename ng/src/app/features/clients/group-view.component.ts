import { LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injector, OnInit, TemplateRef, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { DateFormatPipe, PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { DataTableView, toDataTableView } from '../offices/office-view.component';
import { StatusLookupPipe } from '../organization/org-shared';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngOrderBy } from './s5-shared';
import { DropdownDirective, DropdownToggleDirective, NgNumberPipe } from './s5-ui';
import { legacyModalOptions } from '../../shared/legacy-modal';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

const CLOSED_LOAN = [
  'loanStatusType.closed.written.off',
  'loanStatusType.closed.obligations.met',
  'loanStatusType.closed.reschedule.outstanding.amount',
  'loanStatusType.withdrawn.by.client',
  'loanStatusType.rejected',
];
/** ViewGroupController's closed-savings list (it does not include pre-mature closure, unlike the client view). */
const CLOSED_SAVING = ['savingsAccountStatusType.withdrawn.by.applicant', 'savingsAccountStatusType.closed', 'savingsAccountStatusType.rejected'];

/**
 * Route `#/viewgroup/:id` (S5-R027). Port of views/groups/viewgroup.html + ViewGroupController.js: header, action
 * buttons and the "More" menu, member list with JLG links, next-meeting panel, GLIM/GSIM, loan and savings overviews,
 * details/summary panel, and the General / Notes / Committee / datatable tabs. The original's tabset has no
 * persisted tab name, so it always opens on General.
 */
@Component({
  selector: 'mifos-group-view',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [
    FormsModule,
    LowerCasePipe,
    TranslatePipe,
    NgbTooltip,
    ApiValidateComponent,
    HasPermissionDirective,
    DateFormatPipe,
    PrettifyDataTableColumnPipe,
    StatusLookupPipe,
    NgNumberPipe,
    DropdownDirective,
    DropdownToggleDirective,
  ],
  template: `
    <div class="content-container">
      @let g = group();
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a [attr.href]="'#/viewoffice/' + (g.officeId ?? '')">{{ g.officeName }}</a></li>
        <li [class.ng-hide]="!g.centerName" class="breadcrumb-item"><a [attr.href]="'#/viewcenter/' + (g.centerId ?? '')">{{ g.centerName }}</a></li>
        <li class="breadcrumb-item">{{ g.name }}</li>
      </ul>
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
      <ng-template #unassignTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.unassignstaff' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="confirmUnassign()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4 class="">
              <i class="fa fa-circle {{ g.status?.code | statusLookup }}"> </i>
              <i class="fa fa-group"></i>{{ g.name }}
              <i class="fa fa-barcode"></i>
              {{ 'label.heading.accnum' | translate }}: {{ g.accountNo }} | <i class="fa fa-building"></i>
              {{ 'label.heading.office' | translate }}: "{{ g.officeName }}" |
              <i class="fa fa-map-marker"></i> {{ 'label.heading.center' | translate }}: "{{ g.centerName }}"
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
              <li class="uib-tab nav-item" [class.active]="active() === 2">
                <a href="" class="nav-link" (click)="select(2, $event)" [class.active]="active() === 2">{{ 'label.heading.committee' | translate }}</a>
              </li>
              @for (t of groupdatatables(); track $index; let i = $index) {
                <li class="uib-tab nav-item" [class.active]="active() === 3 + i" [mifosHasPermission]="'READ_' + t.registeredTableName">
                  <a href="" class="nav-link" (click)="select(3 + i, $event)" [class.active]="active() === 3 + i">{{ t.registeredTableName }}</a>
                </li>
              }
            </ul>
            <div class="tab-content">
              <div class="tab-pane" [class.active]="active() === 0">
                <div>
                  <div class="">
                    <div class="btn-group float-end" [class.ng-hide]="g.status?.value === 'Closed'">
                      <a [attr.href]="'#/editgroup/' + (g.id ?? '') + '?managecode=2'" class="btn btn-primary" [mifosHasPermission]="'UPDATE_GROUP'"
                        [class.ng-hide]="g.status?.value === 'Active'"><i class="fa fa-check"></i> {{ 'label.button.activate' | translate }}
                      </a>
                      <a [attr.href]="'#/editgroup/' + (g.id ?? '') + '?managecode=1'" [mifosHasPermission]="'UPDATE_GROUP'" class="btn btn-primary">
                        <i class="fa fa-edit "></i> {{ 'label.button.edit' | translate }}
                      </a>
                      <a [class.ng-hide]="!g.active" [attr.href]="'#/new_group_saving_application/' + (g.id ?? '')" [mifosHasPermission]="'CREATE_SAVINGSACCOUNT'"
                        class="btn btn-primary">
                        <i class="fa fa-file "></i> {{ 'label.button.groupsavingapplication' | translate }}
                      </a>
                      <a [class.ng-hide]="!g.active" [attr.href]="'#/new_gsim_application/' + (g.id ?? '')" [mifosHasPermission]="'CREATE_SAVINGSACCOUNT'"
                        class="btn btn-primary"><i class="fa fa-copy "></i>{{ 'label.button.gsimapplication' | translate }}
                      </a>
                      <a [class.ng-hide]="!g.active" [attr.href]="'#/newgrouploanaccount/' + (g.id ?? '')" class="btn btn-primary" [mifosHasPermission]="'CREATE_LOAN'">
                        <i class="fa fa-file "></i> {{ 'label.button.grouploanapplication' | translate }}
                      </a>
                      <a [class.ng-hide]="!(g.active && isGroupMembersAvailable())" [attr.href]="'#/newjlgloanaccount/' + (g.id ?? '')" [mifosHasPermission]="'CREATE_LOAN'"
                        class="btn btn-primary">
                        <i class="fa fa-copy "></i> {{ 'label.button.bulkjlgloanapplication' | translate }}
                      </a>
                      <a [class.ng-hide]="!(g.active && isGroupMembersAvailable())" [attr.href]="'#/newglimaccount/' + (g.id ?? '')" [mifosHasPermission]="'CREATE_LOAN'"
                        class="btn btn-primary">
                        <i class="fa fa-copy"></i>{{ 'label.button.glimloanapplication' | translate }}
                      </a>
                      <span mifosDropdown class="btn-group">
                        <a class="btn btn-primary " mifosDropdownToggle>
                          {{ 'label.button.more' | translate }}
                          <span class="caret"></span>
                        </a>
                        <ul class="dropdown-menu dropdown-menu-end">
                          <li>
                            <a [attr.href]="'#/groupattendance?groupId=' + (g.id ?? '') + '&calendarId=' + (g.collectionMeetingCalendar?.id ?? '')"
                              [mifosHasPermission]="'SAVEORUPDATEATTENDANCE_MEETING'" [class.ng-hide]="!g.collectionMeetingCalendar" class="dropdown-item"
                              >{{ 'label.button.attendance' | translate }}
                            </a>
                          </li>
                          <li>
                            <a [attr.href]="'#/assignstaff/' + (g.id ?? '') + '/groups'" [class.ng-hide]="g.staffId" [mifosHasPermission]="'ASSIGNSTAFF_GROUP'" class="dropdown-item">
                              {{ 'label.button.assignstaff' | translate }}
                            </a>
                          </li>
                          <li>
                            <a (click)="openModal(unassignTpl)" [class.ng-hide]="!g.staffId" [mifosHasPermission]="'UNASSIGNSTAFF_GROUP'" class="dropdown-item">
                              {{ 'label.button.unassignstaff' | translate }}
                            </a>
                          </li>
                          <li>
                            <a (click)="openModal(deleteTpl)" [class.ng-hide]="g.status?.value === 'Active'" [mifosHasPermission]="'DELETE_GROUP'" class="dropdown-item">
                              {{ 'label.button.delete' | translate }}
                            </a>
                          </li>
                          <li>
                            <a [attr.href]="'#/closegroup/' + (g.id ?? '')" [mifosHasPermission]="'CLOSE_GROUP'" class="dropdown-item">{{ 'label.button.close' | translate }} </a>
                          </li>
                          <li [class.ng-hide]="g.status?.value !== 'Active'">
                            <a [attr.href]="'#/attachmeeting/' + (g.id ?? '') + '/groups'" [class.ng-hide]="g.collectionMeetingCalendar"
                              [mifosHasPermission]="'CREATE_MEETING'" class="dropdown-item">
                              {{ 'label.button.attachmeeting' | translate }}
                            </a>
                          </li>
                        </ul>
                      </span>
                    </div>
                    <div class="toolbar"><br /></div>
                  </div>
                  <div class="">
                    <div class="row client">
                      <div class="col-sm-9 col-md-9 ">
                        <div [class.ng-hide]="g.status?.value !== 'Closed'">
                          <h3>{{ 'label.heading.groupclosed' | translate }}</h3>
                        </div>
                        <div id="center" class="row">
                          <div class="col-md-7">
                            <div class="card border">
                              <div class="card-header">
                                <h3 class="card-title ng-binding">{{ 'label.heading.clients' | translate }}</h3>
                              </div>
                              <div class="card-body">
                                <div class="list-group row mx-0">
                                  <div class="col-md-12 primarydiv" [class.ng-hide]="g.status?.value === 'Closed'">
                                    <a [attr.href]="'#/addmember?groupId=' + (g.id ?? '') + '&officeId=' + (g.officeId ?? '')" class="btn btn-primary float-end"
                                      [mifosHasPermission]="'CREATE_CLIENT'"><i class="fa fa-plus-sign-alt "></i>{{ 'label.button.add' | translate }}</a
                                    >
                                    <a [attr.href]="'#/membermanage/' + (g.id ?? '')" class="btn btn-primary float-end" [mifosHasPermission]="'ASSOCIATECLIENTS_GROUP'"
                                      ><i class="fa fa-edit "></i>{{ 'label.button.managemembers' | translate }}</a
                                    >
                                    <a [attr.href]="'#/transferclients/' + (g.id ?? '')" class="btn btn-primary float-end" [mifosHasPermission]="'TRANSFERCLIENTS_GROUP'"
                                      ><i class="fa fa-arrow-right "></i>{{ 'label.button.transferclients' | translate }}</a
                                    >
                                  </div>
                                  <table class="table table-sm marginbottom0 px-0" style="display:inline-table;">
                                    <thead>
                                      <tr class="graybg">
                                        <th>{{ 'label.heading.accnum' | translate }}</th>
                                        <th>{{ 'label.heading.name' | translate }}</th>
                                        <th>{{ 'label.heading.actions' | translate }}</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      @for (member of g.clientMembers ?? []; track $index) {
                                        <tr class="pointer-main">
                                          <td class="pointer" (click)="routeTo('/viewclient/' + member.id)">
                                            <i class="fa fa-stop {{ member.status?.code | statusLookup }}" [ngbTooltip]="member.status?.value"></i>
                                            {{ member.accountNo }}
                                          </td>
                                          <td class="pointer" (click)="routeTo('/viewclient/' + member.id)">{{ member.displayName }}</td>
                                          <td>
                                            <a class="btn btn-primary btn-sm" [attr.href]="'#/newindividualjlgloanaccount/' + g.id + '/' + member.id"
                                              [class.ng-hide]="member.status?.code !== 'clientStatusType.active'"><i class="fa fa-plus "></i>{{
                                                'label.button.jlgloanapplication' | translate
                                              }}</a
                                            >
                                          </td>
                                        </tr>
                                      }
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div class="col-md-5 meeting">
                            <div class="alert alert-warning" role="alert">
                              <table>
                                <tbody><tr>
                                  <th>{{ 'label.heading.nextmeetingon' | translate }}</th>
                                  <td>
                                    <span class="padded-td"
                                      >{{ g.collectionMeetingCalendar?.nextTenRecurringDates?.[0] | dateFormat }}&nbsp;
                                      <a [attr.href]="'#/editcalendar/' + (entityType() | lowercase) + '/' + (entityId() ?? '') + '/' + (g.collectionMeetingCalendar?.id ?? '')"
                                        [class.ng-hide]="!(g.collectionMeetingCalendar && editMeeting())"><i class="fa fa-edit "></i></a>
                                      <span class="marginleftn7px" [class.ng-hide]="g.collectionMeetingCalendar?.nextTenRecurringDates?.[0]">{{
                                        'label.unassigned' | translate
                                      }}</span></span
                                    >
                                  </td>
                                </tr>
                                <tr [class.ng-hide]="!g.collectionMeetingCalendar?.humanReadable">
                                  <th>{{ 'label.heading.meetingfrequency' | translate }}</th>
                                  <td><span class="padded-td">{{ g.collectionMeetingCalendar?.humanReadable }}</span></td>
                                </tr>
                                <tr [class.ng-hide]="g.status?.value !== 'Closed'">
                                  <th>{{ 'label.heading.closedate' | translate }}</th>
                                  <td><span class="padded-td">{{ g.timeline?.closedOnDate | dateFormat }}</span></td>
                                </tr></tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                        <div>
                          <div class="span gray-head">
                            <span class="boldlabel">
                              <strong>{{ 'label.heading.glimloanaccoverview' | translate }}</strong>
                            </span>
                          </div>
                          <table class="table col-md-5">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.glimId' | translate }}</th>
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.product' | translate }}</th>
                                <th>{{ 'label.heading.loanamount' | translate }}</th>
                                <th>{{ 'label.heading.status' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (glim of glim(); track $index) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeToGLIM(glim)">{{ glim.glimId }}</td>
                                  <td class="pointer" (click)="routeToGLIM(glim)">{{ glim.accountNumber }}</td>
                                  <td class="pointer" (click)="routeToGLIM(glim)">{{ glim.childGLIMAccounts?.[0]?.productName }}</td>
                                  <td class="pointer" (click)="routeToGLIM(glim)">{{ glim.parentPrincipalAmount }}</td>
                                  <td class="pointer" (click)="routeToGLIM(glim)">{{ glim.loanStatus }}</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                        <div>
                          <div class="span gray-head">
                            <span class="boldlabel">
                              <strong>{{ 'label.heading.gsimoverview' | translate }}</strong>
                            </span>
                          </div>
                          <table class="table">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.gsimId' | translate }}</th>
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.product' | translate }}</th>
                                <th>{{ 'label.heading.balance' | translate }}</th>
                                <th>{{ 'label.heading.status' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (gsim of gsim(); track $index) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeToGSIM(gsim.accountNumber)">{{ gsim.gsimId }}</td>
                                  <td class="pointer" (click)="routeToGSIM(gsim.accountNumber)">{{ gsim.accountNumber }}</td>
                                  <td class="pointer" (click)="routeToGSIM(gsim.accountNumber)">{{ gsim.childGSIMAccounts?.[0]?.productName }}</td>
                                  <td class="pointer" (click)="routeToGSIM(gsim.accountNumber)">{{ gsim.parentBalance }}</td>
                                  <td class="pointer" (click)="routeToGSIM(gsim.accountNumber)">{{ gsim.savingsStatus }}</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                        <div [class.ng-hide]="!accounts().loanAccounts">
                          <div class="float-end">
                            <span [class.ng-hide]="!accounts().loanAccounts">
                              <button [class.ng-hide]="!openLoan()" type="button" class="btn-primary btn btn-sm" (click)="openLoan.set(!openLoan())">
                                {{ 'label.button.viewclosedloans' | translate }}
                              </button>
                              <button [class.ng-hide]="openLoan()" type="button" class="btn-primary btn btn-sm" (click)="openLoan.set(!openLoan())">
                                {{ 'label.button.viewactiveloans' | translate }}
                              </button>
                            </span>
                          </div>
                          <div class="span gray-head">
                            <span class="boldlabel">
                              <strong>{{ 'label.heading.loanaccoverview' | translate }}</strong>
                            </span>
                          </div>
                          <table class="table" [class.ng-hide]="!openLoan()">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.products' | translate }}</th>
                                <th>{{ 'label.heading.loanamount' | translate }}</th>
                                <th>{{ 'label.heading.outstandingamount' | translate }}</th>
                                <th>{{ 'label.heading.dueamount' | translate }}</th>
                                <th class="center">{{ 'label.heading.type' | translate }}</th>
                                <th class="center">{{ 'label.heading.actions' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (loanaccount of loanRows(false); track loanaccount.id) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                    <i [class.ng-hide]="loanaccount.inArrears" [ngbTooltip]="loanaccount.status?.value" class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}"></i>
                                    <i [class.ng-hide]="!loanaccount.inArrears" [ngbTooltip]="loanaccount.status?.value"
                                      class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}overdue"></i>
                                    {{ loanaccount.accountNo }}
                                  </td>
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.productName }}</td>
                                  @if (loanaccount.loanType?.value === 'Individual') {
                                    <td class="pointer center" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                      <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-user fa-large"></i>
                                    </td>
                                  }
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.originalLoan | ngNumber }}</td>
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.loanBalance | ngNumber }}</td>
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.amountPaid | ngNumber }}</td>
                                  @if (loanaccount.loanType?.value !== 'Individual') {
                                    <td class="pointer center" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                      <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-group fa-large"></i>
                                    </td>
                                  }
                                  @if (loanaccount.status?.active) {
                                    <td class="pointer center">
                                      <a [ngbTooltip]="'label.button.makerepayment' | translate" [attr.href]="'#/loanaccount/' + loanaccount.id + '/repayment'"
                                        class="btn btn-sm btn-xs btn-primary ng-binding"><i class="fa fa-dollar "></i></a>
                                    </td>
                                  }
                                  @if (loanaccount.status?.pendingApproval) {
                                    <td class="pointer center">
                                      <a [ngbTooltip]="'label.button.approve' | translate" [attr.href]="'#/loanaccount/' + loanaccount.id + '/approve'"
                                        class="btn btn-sm btn-xs btn-primary ng-binding"><i class="fa fa-check "></i></a>
                                    </td>
                                  }
                                  @if (!loanaccount.status?.pendingApproval && !loanaccount.status?.active) {
                                    <td class="pointer center">
                                      <a [ngbTooltip]="'label.button.disburse' | translate" [attr.href]="'#/loanaccount/' + loanaccount.id + '/disburse'"
                                        class="btn btn-sm btn-xs btn-primary ng-binding"><i class="fa fa-flag "></i></a>
                                    </td>
                                  }
                                </tr>
                              }
                            </tbody>
                          </table>
                          <table class="table" [class.ng-hide]="openLoan()">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.products' | translate }}</th>
                                <th>{{ 'label.heading.type' | translate }}</th>
                                <th>{{ 'label.heading.closedate' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (loanaccount of loanRows(true); track loanaccount.id) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                    <i [ngbTooltip]="loanaccount.status?.value" class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}"></i>
                                    {{ loanaccount.accountNo }}
                                  </td>
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.productName }}</td>
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">{{ loanaccount.loanType?.value }}</td>
                                  @if (loanaccount.loanType?.value === 'Individual') {
                                    <td class="pointer center" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                      <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-user fa-large"></i>
                                    </td>
                                  } @else {
                                    <td class="pointer center" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                      <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-group fa-large"></i>
                                    </td>
                                  }
                                  <td class="pointer" (click)="routeTo('/viewloanaccount/' + loanaccount.id)">
                                    <span [class.ng-hide]="!loanaccount.timeline?.closedOnDate">{{ loanaccount.timeline?.closedOnDate | dateFormat }}</span>
                                  </td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                        <div [class.ng-hide]="!accounts().savingsAccounts">
                          <div class="float-end">
                            <span [class.ng-hide]="!accounts().savingsAccounts">
                              <button [class.ng-hide]="!openSaving()" type="button" (click)="openSaving.set(!openSaving())" class="btn-primary btn btn-sm">
                                {{ 'label.button.viewclosedsavings' | translate }}
                              </button>
                              <button [class.ng-hide]="openSaving()" type="button" (click)="openSaving.set(!openSaving())" class="btn-primary btn btn-sm">
                                {{ 'label.button.viewactivesavings' | translate }}
                              </button>
                            </span>
                          </div>
                          <div class="span gray-head">
                            <span class="boldlabel">
                              <strong>{{ 'label.heading.savingsaccoverview' | translate }}</strong>
                            </span>
                          </div>
                          <table class="table" [class.ng-hide]="!openSaving()">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.products' | translate }}</th>
                                <th>{{ 'label.heading.balance' | translate }}</th>
                                <th>{{ 'label.heading.actions' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (s of savingRows(false); track s.id) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">
                                    <i [ngbTooltip]="s.status?.value" class="fa fa-stop {{ s.status?.code | statusLookup }}"></i>
                                    {{ s.accountNo }}
                                  </td>
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">{{ s.productName }}</td>
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">{{ s.accountBalance | ngNumber }}</td>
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
                                        ><i class="fa fa-check "></i></a>
                                    </td>
                                  }
                                  @if (!s.status?.submittedAndPendingApproval && !s.status?.active) {
                                    <td class="pointer">
                                      <a [ngbTooltip]="'label.button.undoapproval' | translate" [attr.href]="'#/savingaccount/' + s.id + '/undoapproval'"
                                        class="btn btn-sm btn-xs btn-primary ng-binding"><i class="fa fa-undo "></i></a>
                                      <a [ngbTooltip]="'label.button.activate' | translate" [attr.href]="'#/savingaccount/' + s.id + '/activate'" class="btn btn-sm btn-xs btn-primary ng-binding"
                                        ><i class="fa fa-check-circle-o "></i></a>
                                    </td>
                                  }
                                </tr>
                              }
                            </tbody>
                          </table>
                          <table class="table" [class.ng-hide]="openSaving()">
                            <thead>
                              <tr class="graybg">
                                <th>{{ 'label.heading.accnum' | translate }}</th>
                                <th>{{ 'label.heading.products' | translate }}</th>
                                <th>{{ 'label.heading.status' | translate }}</th>
                                <th>{{ 'label.heading.closedate' | translate }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (s of savingRows(true); track s.id) {
                                <tr class="pointer-main">
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">
                                    <i [ngbTooltip]="s.status?.value" class="fa fa-stop {{ s.status?.code | statusLookup }}"></i>
                                    {{ s.accountNo }}
                                  </td>
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">{{ s.productName }}</td>
                                  <td class="pointer" (click)="routeTo('/viewsavingaccount/' + s.id)">{{ s.status?.value }}</td>
                                  <td [class.ng-hide]="!s.timeline?.closedOnDate">{{ s.timeline?.closedOnDate | dateFormat }}</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                      </div>
                      <div class="col-sm-3 col-md-3">
                        <div class="img-thumbnail">
                          <div class="">
                            <h4><strong>{{ g.name }} {{ 'label.heading.details' | translate }}</strong></h4>
                            <table class="table-minified">
                              <tbody><tr [class.ng-hide]="!g.activationDate">
                                <th>{{ 'label.heading.activationdate' | translate }}</th>
                                <td><span class="padded-td">{{ g.activationDate | dateFormat }}</span></td>
                              </tr>
                              <tr [class.ng-hide]="!g.staffName">
                                <th>{{ 'label.heading.staff' | translate }}</th>
                                <td><span class="padded-td">{{ g.staffName }}</span></td>
                              </tr>
                              <tr [class.ng-hide]="!g.externalId">
                                <th>{{ 'label.input.externalid' | translate }}</th>
                                <td><span class="padded-td">{{ g.externalId }}</span></td>
                              </tr>
                              <tr [class.ng-hide]="!g.centerName">
                                <td>{{ 'label.heading.center' | translate }}</td>
                                <td>
                                  <span class="padded-td"><a class="mb-0" [attr.href]="'#/viewcenter/' + (g.centerId ?? '')">{{ g.centerName }}</a></span>
                                </td>
                              </tr></tbody>
                            </table>
                            <h4><strong>{{ 'label.heading.summary' | translate }}</strong></h4>
                            <table class="table-minified">
                              <tbody>@for (row of summaryRows; track row[1]) {
                                <tr>
                                  <th>{{ row[0] | translate }}</th>
                                  <td>{{ summary()?.[row[1]] }}</td>
                                </tr>
                              }</tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="tab-pane" [class.active]="active() === 1">
                <br />
                <form ngNativeValidate (submit)="$event.preventDefault()">
                  <div class="mb-3 row">
                    <div class="col-sm-8 col-md-8">
                      <textarea ng-model="formData.note" rows="1" class="form-control" id="textarea" name="note" [attr.placeholder]="'label.input.enternote' | translate" [(ngModel)]="note"></textarea>
                    </div>
                    <div class="col-sm-1 col-md-1"></div>
                    <div class="col-sm-3 col-md-3">
                      <button class="btn btn-primary" type="submit" (click)="saveNote()" [mifosHasPermission]="'CREATE_GROUPNOTE'">{{ 'label.button.add' | translate }}</button>
                    </div>
                  </div>
                </form>
                <div class="">
                  <br />
                  @for (groupNote of sortedNotes(); track $index) {
                    <div>
                      <blockquote>
                        <p>{{ groupNote.note }}</p>
                        {{ groupNote.id }}
                        <small>{{ 'label.createdby' | translate }} :&nbsp;{{ groupNote.createdByUsername }}</small>
                        <small>{{ 'label.createdon' | translate }} :&nbsp;{{ groupNote.createdOn | dateFormat }}</small>
                      </blockquote>
                    </div>
                  }
                </div>
              </div>
              <div class="tab-pane" [class.active]="active() === 2">
                <div class="">
                  <div class="" [class.ng-hide]="g.status?.value === 'Closed'">
                    <a [attr.href]="'#/addrole/' + (g.id ?? '')" [mifosHasPermission]="'ASSIGNROLE_GROUP'" class="btn btn-primary float-end">
                      <i class="fa fa-plus-sign-alt "></i>
                      {{ 'label.button.add' | translate }}</a
                    >
                  </div>
                  <table class="table ">
                    <thead>
                      <tr>
                        <th>{{ 'label.heading.role' | translate }}</th>
                        <th>{{ 'label.heading.name' | translate }}</th>
                        <th>{{ 'label.heading.clientid' | translate }}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (grouprole of g.groupRoles ?? []; track $index) {
                        <tr>
                          <td>{{ grouprole.role?.name }}</td>
                          <td><a [attr.href]="'#/viewclient/' + grouprole.clientId">{{ grouprole.clientName }}</a></td>
                          <td>{{ grouprole.clientId }}</td>
                          <td>
                            <button type="button" class="btn btn-primary" [class.ng-hide]="g.status?.value === 'Closed'" [mifosHasPermission]="'UNASSIGNROLE_GROUP'"
                              (click)="delrole(grouprole.id)">
                              {{ 'label.button.unassign' | translate }}
                            </button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
              @for (t of groupdatatables(); track $index; let i = $index) {
                <div class="tab-pane" [class.active]="active() === 3 + i">
                  <div>
                    <div [class.ng-hide]="isClosedGroup()" class="btn-group float-end">
                      <a [class.ng-hide]="!dt()?.isData" class="btn btn-danger float-end" (click)="deleteAll(t.registeredTableName, g.id)"
                        [mifosHasPermission]="'DELETE_' + t.registeredTableName"><i class="fa fa-trash "></i> {{ 'label.button.deleteall' | translate }}
                      </a>
                      <a [class.ng-hide]="!dt()?.showAdd" [attr.href]="'#/makedatatableentry/' + t.registeredTableName + '/' + g.id + '?fromEntity=group'" class="btn btn-primary"
                        [mifosHasPermission]="'CREATE_' + t.registeredTableName"><i class="fa fa-plus "></i>{{ 'label.button.add' | translate }}
                      </a>
                      <a [class.ng-hide]="!dt()?.showEdit" [attr.href]="'#/viewsingledatatableentry/' + t.registeredTableName + '/' + g.id + '?mode=edit'"
                        class="btn btn-primary" [mifosHasPermission]="'UPDATE_' + t.registeredTableName"><i class="fa fa-edit "></i>{{ 'label.button.edit' | translate }}
                      </a>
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
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class GroupViewComponent implements OnInit {
  readonly groupId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);

  readonly group = signal<any>({});
  readonly summary = signal<any>(null);
  readonly accounts = signal<any>({});
  readonly notes = signal<any[]>([]);
  readonly notesPredicate = signal<string | null>(null);
  readonly glim = signal<any[]>([]);
  readonly gsim = signal<any[]>([]);
  readonly groupdatatables = signal<any[]>([]);
  readonly dt = signal<DataTableView | null>(null);
  readonly active = signal(0);
  readonly openLoan = signal(true);
  readonly openSaving = signal(true);
  readonly entityId = signal<unknown>(null);
  readonly entityType = signal<string>('');
  readonly editMeeting = signal(false);
  readonly isGroupMembersAvailable = computed(() => (this.group().clientMembers ?? []).length > 0);
  readonly isClosedGroup = computed(() => this.group().status?.value === 'Closed');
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
    const id = this.groupId();
    this.api.get(['groups', id], { associations: 'all' }).pipe(quiet()).subscribe((data: any) => {
      this.group.set(data);
      if (data.collectionMeetingCalendar) {
        this.entityId.set(data.id);
        this.entityType.set(data.collectionMeetingCalendar.entityType?.value ?? '');
        if (this.entityType() === 'GROUPS' && data.hierarchy === '.' + data.id + '.') {
          this.editMeeting.set(true);
        }
      }
    });
    this.api.get<any[]>(['runreports', 'GroupSummaryCounts'], { genericResultSet: 'false', R_groupId: id }).pipe(quiet()).subscribe((d) => this.summary.set(d?.[0] ?? null));
    this.api.get(['groups', id, 'accounts']).pipe(quiet()).subscribe((d: any) => this.accounts.set(d ?? {}));
    this.api.get<any[]>(['groups', id, 'notes']).pipe(quiet()).subscribe((d) => this.notes.set(d ?? []));
    this.api.get<any[]>(['groups', id, 'glimaccounts']).pipe(quiet()).subscribe((d) => this.glim.set(d ?? []));
    this.api.get<any[]>(['groups', id, 'gsimaccounts']).pipe(quiet()).subscribe((d) => this.gsim.set(d ?? []));
    this.api.get<any[]>(['datatables'], { apptable: 'm_group' }).pipe(quiet()).subscribe((d) => this.groupdatatables.set(d ?? []));
  }

  select(index: number, event: Event): void {
    event.preventDefault();
    if (this.active() === index) {
      return;
    }
    this.active.set(index);
    if (index >= 3) {
      const table = this.groupdatatables()[index - 3];
      this.api.get(['datatables', table.registeredTableName, this.groupId()], { genericResultSet: 'true' }).pipe(quiet()).subscribe((data: any) => this.dt.set(toDataTableView(data)));
    }
  }

  loanRows(closed: boolean): any[] {
    return ngOrderBy(this.accounts().loanAccounts ?? [], 'productName').filter((l) => CLOSED_LOAN.includes(l.status?.code) === closed);
  }

  savingRows(closed: boolean): any[] {
    return ngOrderBy(this.accounts().savingsAccounts ?? [], 'productName').filter((s) => CLOSED_SAVING.includes(s.status?.code) === closed);
  }

  routeTo(path: string): void {
    this.nav.go(path);
  }

  routeToGLIM(glim: any): void {
    this.nav.go('/viewglimaccount/' + this.groupId() + '/' + glim.accountNumber + '/' + glim.glimId);
  }

  routeToGSIM(accountNumber: unknown): void {
    this.nav.go('/viewgsimaccount/' + this.groupId() + '/' + accountNumber);
  }

  openModal(tpl: TemplateRef<unknown>): void {
    this.ref = this.modals.open(tpl, legacyModalOptions({ injector: this.injector }));
    this.ref.result.catch(() => undefined);
  }

  confirmDelete(): void {
    this.api.delete(['groups', this.groupId()]).subscribe({
      next: () => {
        this.ref?.close('delete');
        this.nav.go('/groups');
      },
      error: () => undefined,
    });
  }

  confirmUnassign(): void {
    this.api.post(['groups', this.groupId()], { staffId: this.group().staffId }, { command: 'unassignstaff' }).subscribe({
      next: () => {
        this.ref?.close('unassign');
        this.nav.reload();
      },
      error: () => undefined,
    });
  }

  delrole(roleId: unknown): void {
    const id = this.groupId();
    this.api.post(['groups', id], {}, { command: 'unassignRole', roleId: roleId as number }).subscribe({
      next: () => this.api.get(['groups', id]).pipe(quiet()).subscribe(() => this.nav.reload()),
      error: () => undefined,
    });
  }

  saveNote(): void {
    const text = this.note;
    this.api.post(['groups', this.groupId(), 'notes'], { note: text }).subscribe({
      next: (data: any) => {
        this.notes.update((list) => [...list, { id: data.resourceId, note: text, createdByUsername: 'test', createdOn: new Date() }]);
        this.note = '';
        this.notesPredicate.set('-id');
      },
      error: () => undefined,
    });
  }

  deleteAll(table: string, entityId: unknown): void {
    this.api.delete(['datatables', table, entityId as string], { genericResultSet: 'true' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  viewDataTable(table: string, data: any): void {
    if (this.dt()?.isMultirow) {
      this.nav.go('/viewdatatableentry/' + table + '/' + this.group().id + '/' + data.row[0]);
    } else {
      this.nav.go('/viewsingledatatableentry/' + table + '/' + this.group().id);
    }
  }
}
