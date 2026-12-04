import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, NO_ERRORS_SCHEMA, OnDestroy, OnInit, TemplateRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { currentApiConfig } from '../../core/api-config';
import { AppNav } from '../admin-system/support/app-nav';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { DateFormatPipe, PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { toDataTableView, DataTableView } from '../offices/office-view.component';
import { StatusLookupPipe } from '../organization/org-shared';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngOrderBy } from './s5-shared';
import { DropdownDirective, DropdownToggleDirective, NgNumberPipe, useTabPersistence } from './s5-ui';
import { legacyModalOptions } from '../../shared/legacy-modal';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** models/ClientStatus.js: the action buttons per client status. */
export const CLIENT_STATUS_BUTTONS: Record<string, any> = {
  Pending: [
    { name: 'label.button.edit', href: '#/editclient', icon: 'fa fa-edit', taskPermissionName: 'UPDATE_CLIENT' },
    { name: 'label.button.activate', href: '#/client', subhref: 'activate', icon: 'fa fa-check', taskPermissionName: 'ACTIVATE_CLIENT' },
    { name: 'label.button.close', href: '#/client', subhref: 'close', icon: 'fa fa-remove-circle', taskPermissionName: 'CLOSE_CLIENT' },
    { name: 'label.button.reject', href: '#/client', subhref: 'reject', icon: 'fa fa-remove-circle', taskPermissionName: 'REJECT_CLIENT' },
    { name: 'label.button.withdraw', href: '#/client', subhref: 'withdraw', icon: 'fa fa-remove-circle', taskPermissionName: 'WITHDRAW_CLIENT' },
  ],
  Closed: [{ name: 'label.button.reactivate', href: '#/client', subhref: 'reactivate', icon: 'fa fa-check', taskPermissionName: 'REACTIVATE_CLIENT' }],
  Rejected: [{ name: 'label.button.undoReject', href: '#/client', subhref: 'undoReject', icon: 'icon-ok-sign', taskPermissionName: 'UNDOREJECT_CLIENT' }],
  Withdrawn: [
    { name: 'label.button.undoWithdrawn', href: '#/client', subhref: 'undoWithdrawn', icon: 'icon-ok-sign', taskPermissionName: 'UNDOWITHDRAWAL_CLIENT' },
  ],
  Active: [
    { name: 'label.button.edit', href: '#/editclient', icon: 'fa fa-edit', taskPermissionName: 'UPDATE_CLIENT' },
    { name: 'label.button.newloan', href: '#/newclientloanaccount', icon: 'fa fa-plus', taskPermissionName: 'CREATE_LOAN' },
    { name: 'label.button.newsaving', href: '#/new_client_saving_application', icon: 'fa fa-plus', taskPermissionName: 'CREATE_SAVINGSACCOUNT' },
    { name: 'label.button.newcharge', href: '#/viewclient', subhref: 'addcharge', icon: 'fa fa-plus', taskPermissionName: 'CREATE_CLIENTCHARGE' },
    { name: 'label.button.transferclient', href: '#/transferclient', icon: 'fa fa-arrow-right', taskPermissionName: 'PROPOSETRANSFER_CLIENT' },
    { name: 'label.button.close', href: '#/client', subhref: 'close', icon: 'fa fa-times-circle-o', taskPermissionName: 'CLOSE_CLIENT' },
  ],
  'Transfer in progress': [
    { name: 'label.button.accepttransfer', href: '#/client', subhref: 'acceptclienttransfer', icon: 'fa fa-check', taskPermissionName: 'ACCEPTTRANSFER_CLIENT' },
    { name: 'label.button.rejecttransfer', href: '#/client', subhref: 'rejecttransfer', icon: 'fa fa-times', taskPermissionName: 'REJECTTRANSFER_CLIENT' },
    { name: 'label.button.undotransfer', href: '#/client', subhref: 'undotransfer', icon: 'fa fa-undo', taskPermissionName: 'WITHDRAWTRANSFER_CLIENT' },
  ],
  'Transfer on hold': [
    { name: 'label.button.undotransfer', href: '#/client', subhref: 'undotransfer', icon: 'fa fa-undo', taskPermissionName: 'WITHDRAWTRANSFER_CLIENT' },
  ],
  'Assign Staff': { name: 'label.button.assignstaff', href: '#/client', subhref: 'assignstaff', icon: 'fa fa-user', taskPermissionName: 'ASSIGNSTAFF_CLIENT' },
};

const SAVINGS_ACTION_BUTTONS = [
  { name: 'button.deposit', type: '100', icon: 'fa fa-arrow-up', taskPermissionName: 'DEPOSIT_SAVINGSACCOUNT' },
  { name: 'button.withdraw', type: '100', icon: 'fa fa-arrow-down', taskPermissionName: 'WITHDRAW_SAVINGSACCOUNT' },
  { name: 'button.deposit', type: '300', icon: 'fa fa-arrow-up', taskPermissionName: 'DEPOSIT_RECURRINGDEPOSITACCOUNT' },
  { name: 'button.withdraw', type: '300', icon: 'fa fa-arrow-down', taskPermissionName: 'WITHDRAW_RECURRINGDEPOSITACCOUNT' },
];

const CLOSED_LOAN = [
  'loanStatusType.closed.written.off',
  'loanStatusType.closed.obligations.met',
  'loanStatusType.closed.reschedule.outstanding.amount',
  'loanStatusType.withdrawn.by.client',
  'loanStatusType.rejected',
];
const CLOSED_SAVING = [
  'savingsAccountStatusType.withdrawn.by.applicant',
  'savingsAccountStatusType.closed',
  'savingsAccountStatusType.pre.mature.closure',
  'savingsAccountStatusType.rejected',
];
const CLOSED_SHARE = ['shareAccountStatusType.closed', 'shareAccountStatusType.rejected'];

const ADDRESS_VIEW_FIELDS = [
  ['street', 'label.input.street', 'street'],
  ['addressLine1', 'label.input.addressline1', 'addressLine1'],
  ['addressLine2', 'label.input.addressline2', 'addressLine2'],
  ['addressLine3', 'label.input.addressline3', 'addressLine3'],
  ['city', 'label.input.city', 'city'],
  ['townVillage', 'label.input.town_village', 'townVillage'],
  ['countyDistrict', 'label.input.county_district', 'countyDistrict'],
  ['stateProvinceId', 'label.input.state_province', 'stateName'],
  ['countryId', 'label.input.country', 'countryName'],
  ['postalCode', 'label.input.postal_code', 'postalCode'],
  ['latitude', 'label.input.latitude', 'latitude'],
  ['longitude', 'label.input.longitude', 'longitude'],
  ['isActive', 'label.input.is_active', 'isActive'],
];

const FAMILY_VIEW_FIELDS = [
  ['label.input.firstname', 'firstName'],
  ['label.input.middlename', 'middleName'],
  ['label.input.lastname', 'lastName'],
  ['label.input.qualification', 'qualification'],
  ['label.input.mobileNumber', 'mobileNumber'],
  ['label.input.age', 'age'],
  ['label.input.isDependent', 'isDependent'],
  ['label.input.maritalstatus', 'maritalStatus'],
  ['label.input.gender', 'gender'],
  ['label.input.profession', 'profession'],
];

/** Fixed tab indices of the legacy tabset (uib-tab assigns indices in link order; datatable tabs come last). */
const TAB = { general: 0, address: 1, family: 2, identities: 3, documents: 4, notes: 5, credit: 6, firstDatatable: 7 };

/**
 * Route `#/viewclient/:id` (S5-R004). Port of views/clients/viewclient.html + ViewClientController.js: header, the
 * status action buttons and "More" menu, upcoming charges, loan/savings/fixed/recurring/share overviews with their
 * active/closed toggles, collaterals, the photo/signature panel with its dialogs (upload, webcam capture, delete,
 * zoom), and the General / Address / Family members / Identities / Documents / datatable / Notes / Credit report tabs,
 * with the active tab remembered in `tabPersistence.clientTabset` like the `persistent-tab` directive.
 * Links into loans, savings and shares (S6/S7) still go to the legacy routes.
 */
@Component({
  selector: 'mifos-client-view',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, 
    FormsModule,
    NgTemplateOutlet,
    TranslatePipe,
    NgbTooltip,
    ApiValidateComponent,
    ChosenDirective,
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
      <ul class="breadcrumb">
        <li class="breadcrumb-item">{{ client().officeName }}</li>
        <li class="breadcrumb-item">{{ client().staffName }}</li>
      </ul>

      <ng-template #deleteClientTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.delete' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="deleteClientConfirm()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #deleteSigTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.button.deletesig' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <span [class.ng-hide]="modalDocId() !== -1">{{ 'label.noClientSignature' | translate }}</span> <br />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" [class.ng-hide]="modalDocId() === -1" (click)="deleteSigConfirm()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #photoTpl let-d="dismiss">
        <div class="modal-header silver">
          <img [attr.src]="largeImage() || null" alt="Avatar" />
        </div>
        <div class="modal-body ">
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #signatureTpl let-d="dismiss">
        <div class="modal-header silver">
          <img [attr.src]="largeImage() || null" alt="Signature" />
        </div>
        <div class="modal-body ">
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-danger" (click)="d('cancel'); deleteSig()" [mifosHasPermission]="'DELETE_CLIENTIMAGE'">
            <i class="fa fa-trash-o" aria-hidden="true"></i>{{ 'label.button.delete' | translate }}
          </button>
          <button class="btn btn-primary" (click)="d('cancel'); uploadSig()" [mifosHasPermission]="'CREATE_CLIENTIMAGE'">
            <i class="fa fa-upload" aria-hidden="true"></i>{{ 'label.button.upload' | translate }}
          </button>
        </div>
      </ng-template>
      <ng-template #withoutSignatureTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.noClientSignature' | translate }}</h3>
        </div>
        <div class="modal-body ">
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="d('cancel'); uploadSig()" [mifosHasPermission]="'CREATE_CLIENTIMAGE'">
            <i class="fa fa-upload" aria-hidden="true"></i>{{ 'label.button.upload' | translate }}
          </button>
        </div>
      </ng-template>
      <ng-template #uploadPicTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.selectclientimage' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <br />
          <input type="file" (change)="pickFile($event)" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="uploadPicConfirm()">{{ 'label.button.upload' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #capturePicTpl>
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.captureclientimage' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <div [class.ng-hide]="camError() === null" class="error">{{ 'label.error' | translate }}: {{ camError() }}</div>
          <br />
          <div>
            <div class="left">
              <div class="webcam"><video #camVideo class="webcam-live" autoplay width="320" height="240"></video></div>
            </div>
            <div class="right">
              <canvas id="clientSnapshot" width="320" height="240"></canvas>
            </div>
          </div>
          <div class="center" style="margin-top: 10px">
            <button class="btn btn-warning" (click)="takeScreenshot()">
              <i class="fa fa-camera "></i>
              {{ 'label.button.capture' | translate }}
            </button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-warning" (click)="cancelCapture()">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="uploadScreenshot()">{{ 'label.button.upload' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #deletePicTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.deleteclientimage' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <br />
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="deletePicConfirm()">{{ 'label.button.confirm' | translate }}</button>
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
          <button class="btn btn-primary" (click)="unassignConfirm()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #uploadSigTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.selectclientsignature' | translate }}</h3>
        </div>
        <div class="modal-body">
          <mifos-api-validate />
          <br />
          <input type="file" (change)="pickFile($event)" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" (click)="uploadSigConfirm()">{{ 'label.button.upload' | translate }}</button>
        </div>
      </ng-template>
      <ng-template #deleteNoteTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.delete' | translate }}</h3>
        </div>
        <div class="modal-body">
          <p>{{ 'label.areyousure' | translate }}</p>
        </div>
        <div class="modal-footer">
          <span class="float-end">
            <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="deleteNoteConfirm()">{{ 'label.button.confirm' | translate }}</button>
          </span>
        </div>
      </ng-template>
      <ng-template #editNoteTpl let-d="dismiss">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.edit' | translate }}</h3>
        </div>
        <div class="modal-body">
          <textarea rows="1" class="form-control marginbottom0px" id="textarea" [attr.placeholder]="'label.input.enternote' | translate"
            [(ngModel)]="editNoteText"></textarea>
        </div>
        <div class="modal-footer">
          <span class="float-end">
            <button class="btn btn-warning" (click)="d('cancel')">{{ 'label.button.cancel' | translate }}</button>
            <button class="btn btn-primary" (click)="editNoteConfirm()">{{ 'label.button.confirm' | translate }}</button>
          </span>
        </div>
      </ng-template>

      <!-- Loan/savings row templates shared by the overview tables -->
      <ng-template #savingsActiveRows let-type="type">
        @for (savingaccount of savingsRows(type, false); track savingaccount.id) {
          <tr class="pointer-main">
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">
              <i placement="right" [class.ng-hide]="!(savingaccount.subStatus?.id == 0)" [ngbTooltip]="savingaccount.status?.value"
                class="fa fa-stop {{ savingaccount.status?.code | statusLookup }}"></i>
              <i placement="right" [class.ng-hide]="savingaccount.subStatus?.id == 0" [ngbTooltip]="savingaccount.status?.value + ':' + savingaccount.subStatus?.value"
                class="fa fa-stop {{ savingaccount.status?.code + savingaccount.subStatus?.value | statusLookup }}"></i>
              {{ savingaccount.accountNo }}
            </td>
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">{{ savingaccount.productName }}</td>
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">{{ savingaccount.lastActiveTransactionDate | dateFormat }}</td>
            <td class="pointer center" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">{{ savingaccount.accountBalance | ngNumber }}</td>
            @if (savingaccount.status?.active) {
              <td class="pointer">
                @for (button of savingsActionbuttons; track $index) {
                  <span>
                    @if (savingaccount.depositType?.id == button.type) {
                      <a [ngbTooltip]="'label.' + button.name | translate" [mifosHasPermission]="button.taskPermissionName"
                        (click)="navigateToSavingsOrDepositAccount(button.name.replace('button.', ''), savingaccount.id, savingaccount.depositType?.id)"
                        class="btn btn-sm btn-xs btn-primary ng-binding"><i class="{{ button.icon }} "></i>
                      </a>
                    }
                  </span>
                }
              </td>
            }
            @if (savingaccount.status?.submittedAndPendingApproval) {
              <td class="pointer">
                <a [ngbTooltip]="'label.button.approve' | translate" [mifosHasPermission]="'APPROVE_SAVINGSACCOUNT'" [attr.href]="'#/savingaccount/' + savingaccount.id + '/approve'"
                  class="btn btn-sm btn-xs btn-primary ng-binding">
                  <i class="fa fa-check "></i>
                </a>
              </td>
            }
            @if (!savingaccount.status?.submittedAndPendingApproval && !savingaccount.status?.active) {
              <td class="pointer">
                <a [ngbTooltip]="'label.button.undoapproval' | translate" [mifosHasPermission]="'APPROVALUNDO_SAVINGSACCOUNT'"
                  [attr.href]="'#/savingaccount/' + savingaccount.id + '/undoapproval'" class="btn btn-sm btn-xs btn-primary ng-binding">
                  <i class="fa fa-undo "></i>
                </a>
                <a [ngbTooltip]="'label.button.activate' | translate" [mifosHasPermission]="'ACTIVATE_SAVINGSACCOUNT'"
                  [attr.href]="'#/savingaccount/' + savingaccount.id + '/activate'" class="btn btn-sm btn-xs btn-primary ng-binding">
                  <i class="fa fa-check-circle "></i>
                </a>
              </td>
            }
          </tr>
        }
      </ng-template>
      <ng-template #savingsClosedRows let-type="type">
        @for (savingaccount of savingsRows(type, true); track savingaccount.id) {
          <tr class="pointer-main">
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">
              <i [ngbTooltip]="savingaccount.status?.value" class="fa fa-stop {{ savingaccount.status?.code | statusLookup }}"></i>
              {{ savingaccount.accountNo }}
            </td>
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">{{ savingaccount.productName }}</td>
            <td class="pointer" (click)="routeToSaving(savingaccount.id, savingaccount.depositType?.code)">
              <span [class.ng-hide]="!savingaccount.timeline?.closedOnDate">{{ savingaccount.timeline?.closedOnDate | dateFormat }}</span>
            </td>
          </tr>
        }
      </ng-template>

      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h3 class="client-title">
              <i class="fa fa-circle {{ client().status?.code | statusLookup }}" [ngbTooltip]="client().status?.value" placement="top"></i>
              @if (client().subStatus?.description) {
                <small> [{{ client().subStatus.description }}] </small>
              }
              <strong>{{ client().displayName }} </strong>
              <small>
                {{ 'label.heading.clientno' | translate }}: {{ client().accountNo }} | {{ 'label.input.externalid' | translate }}:
                {{ client().externalId }} | {{ 'label.input.staff' | translate }}: {{ client().staffName }}
              </small>
            </h3>
          </div>
          <div class="overflowhidden marginbottom0 scrollable">
            <ul class="nav nav-tabs">
              <li class="uib-tab nav-item" [class.active]="active() === tab.general">
                <a href="" class="nav-link" (click)="select(tab.general, $event)" [class.active]="active() === tab.general">{{ 'label.heading.general' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === tab.address" [class.ng-hide]="!enableAddress()">
                <a href="" class="nav-link" (click)="select(tab.address, $event)" [class.active]="active() === tab.address">{{ 'label.heading.address' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === tab.family">
                <a href="" class="nav-link" (click)="select(tab.family, $event)" [class.active]="active() === tab.family">{{ 'label.heading.familymembers' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === tab.identities" [mifosHasPermission]="'READ_CLIENTIDENTIFIER'">
                <a href="" class="nav-link" (click)="select(tab.identities, $event)" [class.active]="active() === tab.identities">{{ 'label.heading.identities' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === tab.documents" [mifosHasPermission]="'READ_DOCUMENT'">
                <a href="" class="nav-link" (click)="select(tab.documents, $event)" [class.active]="active() === tab.documents">{{ 'label.heading.documents' | translate }}</a>
              </li>
              @for (clientdatatable of filteredDatatables(); track $index; let i = $index) {
                <li class="uib-tab nav-item" [class.active]="active() === tab.firstDatatable + i" [mifosHasPermission]="'READ_' + clientdatatable.registeredTableName">
                  <a href="" class="nav-link" (click)="select(tab.firstDatatable + i, $event)" [class.active]="active() === tab.firstDatatable + i">{{ clientdatatable.registeredTableName }}</a>
                </li>
              }
              <li class="uib-tab nav-item" [class.active]="active() === tab.notes" [mifosHasPermission]="'READ_CLIENTNOTE'">
                <a href="" class="nav-link" (click)="select(tab.notes, $event)" [class.active]="active() === tab.notes">{{ 'label.heading.notes' | translate }}</a>
              </li>
              <li class="uib-tab nav-item" [class.active]="active() === tab.credit" [mifosHasPermission]="'READ_CLIENTNOTE'">
                <a href="" class="nav-link" (click)="select(tab.credit, $event)" [class.active]="active() === tab.credit">{{ 'label.heading.creditreportcheck' | translate }}</a>
              </li>
            </ul>
            <div class="tab-content">
              <!-- General -->
              <div class="tab-pane row mx-0" [class.active]="active() === tab.general">
                <div class="col-md-11 col-sm-11 btn-group row float-end">
                  @for (button of singleButtons(); track $index) {
                    <a [attr.href]="button.href + '/' + client().id + '/' + (button.subhref ?? '')" class="btn btn-primary btn-offset col-auto"
                      [mifosHasPermission]="button.taskPermissionName"><i class="{{ button.icon }} icon-white"></i>{{ button.name | translate }}</a>
                  }
                  <button type="button" class="btn btn-primary col-auto" (click)="openModal(deleteClientTpl)" [class.ng-hide]="client().status?.value !== 'Pending'"
                    [mifosHasPermission]="'DELETE_CLIENT'">
                    <i class="fa fa-trash-o "></i>{{ 'label.button.delete' | translate }}
                  </button>
                  <a [attr.href]="'#/client/' + client().id + '/updatedefaultaccount'" class="btn btn-primary btn-offset col-auto" [class.ng-hide]="!updateDefaultSavings()"
                    [mifosHasPermission]="'UPDATESAVINGSACCOUNT_CLIENT'"><i class="fa fa-edit "></i>{{ 'label.button.updatedefaultsavings' | translate }}
                  </a>
                  <button type="button" class="btn btn-primary col-auto" (click)="openModal(unassignTpl)" [class.ng-hide]="!client().staffId"
                    [mifosHasPermission]="'UNASSIGNSTAFF_CLIENT'">
                    <i class="fa fa-user "></i>{{ 'label.button.unassignstaff' | translate }}
                  </button>
                  <span mifosDropdown [class.ng-hide]="!client().id" class="btn-group col-auto px-0">
                    <a mifosDropdownToggle class="btn btn-primary">
                      {{ 'label.button.more' | translate }}
                      <span class="caret"></span>
                    </a>
                    <ul class="dropdown dropdown-menu dropdown-menu-end">
                      <li class="">
                        <a [attr.href]="'#/clientscreenreport/' + client().id" [mifosHasPermission]="''" [class.ng-hide]="client().status?.value === 'Transfer on hold'" class="dropdown-item">{{
                          'label.button.clientscreenreports' | translate
                        }}</a>
                      </li>
                      <li>
                        <a (click)="uploadSig()" [mifosHasPermission]="'CREATE_CLIENTIMAGE'" [class.ng-hide]="client().status?.value === 'Transfer on hold'" class="dropdown-item">{{
                          'label.button.uploadsig' | translate
                        }}</a>
                      </li>
                      <li>
                        <a (click)="deleteSig()" [mifosHasPermission]="'DELETE_CLIENTIMAGE'" class="dropdown-item">{{ 'label.button.deletesig' | translate }}</a>
                      </li>
                      <li [class.ng-hide]="!accounts().savingsAccounts">
                        <a (click)="viewstandinginstruction()" [mifosHasPermission]="'CREATE_STANDINGINSTRUCTION'" class="dropdown-item">{{ 'label.button.viewstandinginstruction' | translate }}</a>
                      </li>
                      <li [class.ng-hide]="!accounts().savingsAccounts">
                        <a (click)="createstandinginstruction()" [mifosHasPermission]="'READ_STANDINGINSTRUCTION'" [class.ng-hide]="client().status?.value === 'Transfer on hold'" class="dropdown-item">{{
                          'label.button.createstandinginstruction' | translate
                        }}</a>
                      </li>
                      <li [class.ng-hide]="client().status?.value !== 'Active'">
                        <a [attr.href]="'#/createshareaccount/' + client().id" [mifosHasPermission]="'CREATE_SHAREACCOUNT'" class="dropdown-item">{{ 'label.button.newshareaccount' | translate }}</a>
                      </li>
                      <li [class.ng-hide]="client().status?.value !== 'Active'">
                        <a [attr.href]="'#/createclientcollateral/' + client().id" [mifosHasPermission]="'CREATE_COLLATERAL'" class="dropdown-item">{{ 'label.button.createcollateral' | translate }}</a>
                      </li>
                      <li [class.ng-hide]="client().status?.value !== 'Active'">
                        <a [attr.href]="'#/newclientfixeddepositaccount/' + client().id" [mifosHasPermission]="'CREATE_FIXEDDEPOSITACCOUNT'" class="dropdown-item">{{
                          'label.newfixeddepositaccount' | translate
                        }}</a>
                      </li>
                      <li [class.ng-hide]="client().status?.value !== 'Active'">
                        <a [attr.href]="'#/newclientrecurringdepositaccount/' + client().id" [mifosHasPermission]="'CREATE_RECURRINGDEPOSITACCOUNT'" class="dropdown-item">{{
                          'label.newrecurringdepositaccount' | translate
                        }}</a>
                      </li>
                      <li>
                        <a [attr.href]="'#' + pathToChargeOverview()" [mifosHasPermission]="'READ_CLIENTCHARGE'" class="dropdown-item">{{ 'label.button.chargesoverview' | translate }}</a>
                      </li>
                      <li class="">
                        <a [attr.href]="'#/clients/survey/' + client().id" class="dropdown-item">{{ 'label.survey' | translate }}</a>
                      </li>
                      <li class="">
                        <a [attr.href]="'#/selfservice/createuser/' + client().id" class="dropdown-item">{{ 'label.createselfserviceuser' | translate }}</a>
                      </li>
                    </ul>
                  </span>
                </div>
                <br />
                <br />
                <br />
                <div class="row px-0">
                  <div class="col-sm-9 col-md-9">
                    <div [class.ng-hide]="client().status?.value !== 'Closed'">
                      <h3>{{ 'label.heading.clientclosed' | translate }}</h3>
                    </div>
                    <div [class.ng-hide]="client().status?.value !== 'Rejected'">
                      <h3>{{ 'label.heading.clientrejected' | translate }}</h3>
                    </div>
                    <div [class.ng-hide]="client().status?.value !== 'Withdrawn'">
                      <h3>{{ 'label.heading.withdrawn' | translate }}</h3>
                    </div>
                    <br />
                    <div>
                      <mifos-api-validate />
                      <div class="float-end" [class.ng-hide]="!charges().length">
                        <span>
                          <button type="button" class="btn-primary btn btn-sm" (click)="routeToChargeOverview()">
                            {{ 'label.button.chargesoverview' | translate }}
                          </button>
                        </span>
                      </div>
                      <div [class.ng-hide]="!charges().length">
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.upcomingcharges' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.name' | translate }}</th>
                            <th>{{ 'label.heading.dueasof' | translate }}</th>
                            <th>{{ 'label.heading.due' | translate }}</th>
                            <th>{{ 'label.heading.paid' | translate }}</th>
                            <th>{{ 'label.heading.waived' | translate }}</th>
                            <th>{{ 'label.heading.outstanding' | translate }}</th>
                            <th>{{ 'label.heading.actions' | translate }}</th>
                          </tr>
                          @for (charge of charges(); track $index) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToCharge(charge.id)">
                                <i class="fa fa-stop  {{ !(charge.isWaived || charge.isPaid) | statusLookup }}"></i>&nbsp;{{ charge.name }}
                              </td>
                              <td class="pointer" (click)="routeToCharge(charge.id)">{{ charge.dueDate | dateFormat }}</td>
                              <td class="pointer" (click)="routeToCharge(charge.id)">{{ charge.amount | ngNumber }}</td>
                              <td class="pointer" (click)="routeToCharge(charge.id)">{{ charge.amountPaid | ngNumber }}</td>
                              <td class="pointer" (click)="routeToCharge(charge.id)">{{ charge.amountWaived | ngNumber }}</td>
                              <td class="pointer" (click)="routeToCharge(charge.id)">{{ charge.amountOutstanding | ngNumber }}</td>
                              <td class="pointer center">
                                <a [ngbTooltip]="'label.button.paycharge' | translate" [mifosHasPermission]="'PAY_CLIENTCHARGE'"
                                  [attr.href]="'#/viewclient/' + client().id + '/paycharge/' + charge.id" class="btn btn-sm btn-xs btn-primary ng-binding">
                                  <i class="fa fa-dollar "></i> </a
                                >&thinsp;
                                <a [ngbTooltip]="'label.button.waivecharge' | translate" [mifosHasPermission]="'WAIVE_CLIENTCHARGE'" (click)="waiveCharge(charge.id)"
                                  class="btn btn-sm btn-xs btn-primary ng-binding">
                                  <i class="fa fa-flag "></i>
                                </a>
                              </td>
                            </tr>
                          }</tbody>
                        </table>
                      </div>
                      <br />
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
                      <div [class.ng-hide]="!accounts().loanAccounts">
                        <!-- The legacy markup has this span inside <table>; the HTML parser moves it in front of the table (always visible). -->
                        <span class="span gray-head">
                          <strong>{{ 'label.heading.loanaccoverview' | translate }}</strong>
                        </span>
                        <table class="table table-sm" [class.ng-hide]="!openLoan()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.loanaccount' | translate }}</th>
                            <th>{{ 'label.heading.loanamount' | translate }}</th>
                            <th>{{ 'label.heading.outstandingamount' | translate }}</th>
                            <th>{{ 'label.heading.dueamount' | translate }}</th>
                            <th>{{ 'label.heading.type' | translate }}</th>
                            <th>{{ 'label.heading.actions' | translate }}</th>
                          </tr>
                          @for (loanaccount of loanRows(false); track loanaccount.id) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">
                                <i [class.ng-hide]="loanaccount.inArrears" placement="right" [ngbTooltip]="loanaccount.status?.value"
                                  class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}"></i>
                                <i [class.ng-hide]="!loanaccount.inArrears" placement="right" [ngbTooltip]="loanaccount.status?.value"
                                  class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}overdue"></i>
                                {{ loanaccount.accountNo }}
                              </td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.productName }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.originalLoan | ngNumber }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.loanBalance | ngNumber }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.amountPaid | ngNumber }}</td>
                              @if (loanaccount.loanType?.value === 'Individual') {
                                <td class="pointer center" (click)="routeToLoan(loanaccount.id)">
                                  <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-user"></i>
                                </td>
                              } @else {
                                <td class="pointer center" (click)="routeToLoan(loanaccount.id)">
                                  <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-group"></i>
                                </td>
                              }
                              @if (loanaccount.status?.active) {
                                <td class="pointer center">
                                  <a [ngbTooltip]="'label.button.makerepayment' | translate" [attr.href]="'#/loanaccount/' + loanaccount.id + '/repayment'"
                                    class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-dollar"></i>
                                  </a>
                                </td>
                              }
                              @if (loanaccount.status?.pendingApproval) {
                                <td class="pointer center">
                                  <a [ngbTooltip]="'label.button.approve' | translate" [mifosHasPermission]="'APPROVE_LOAN'"
                                    [attr.href]="'#/loanaccount/' + loanaccount.id + '/approve'" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-check"></i>
                                  </a>
                                </td>
                              }
                              @if (!loanaccount.status?.pendingApproval && !loanaccount.status?.active && !loanaccount.status?.overpaid) {
                                <td class="pointer center">
                                  <a [ngbTooltip]="'label.button.disburse' | translate" [mifosHasPermission]="'DISBURSE_LOAN'"
                                    [attr.href]="'#/loanaccount/' + loanaccount.id + '/disburse'" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-flag"></i>
                                  </a>
                                </td>
                              }
                              @if (!loanaccount.status?.pendingApproval && !loanaccount.status?.active && loanaccount.status?.overpaid) {
                                <td class="pointer center">
                                  <a [ngbTooltip]="'label.button.transferFunds' | translate" [mifosHasPermission]="'DISBURSE_LOAN'"
                                    [attr.href]="'#/accounttransfers/fromloans/' + loanaccount.id" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-exchange"></i>
                                  </a>
                                </td>
                              }
                            </tr>
                          }</tbody>
                        </table>
                        <table class="table table-sm" [class.ng-hide]="openLoan()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.loanaccount' | translate }}</th>
                            <th>{{ 'label.heading.loanamount' | translate }}</th>
                            <th>{{ 'label.heading.outstandingamount' | translate }}</th>
                            <th>{{ 'label.heading.dueamount' | translate }}</th>
                            <th class="center">{{ 'label.heading.type' | translate }}</th>
                            <th>{{ 'label.heading.closedate' | translate }}</th>
                          </tr>
                          @for (loanaccount of loanRows(true); track loanaccount.id) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">
                                <i placement="right" [ngbTooltip]="loanaccount.status?.value" class="fa fa-stop {{ loanaccount.status?.code | statusLookup }}"></i>
                                {{ loanaccount.accountNo }}
                              </td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.productName }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.originalLoan | ngNumber }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.loanBalance | ngNumber }}</td>
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">{{ loanaccount.amountPaid | ngNumber }}</td>
                              @if (loanaccount.loanType?.value === 'Individual') {
                                <td class="pointer center" (click)="routeToLoan(loanaccount.id)">
                                  <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-user fa-large"></i>
                                </td>
                              } @else {
                                <td class="pointer center" (click)="routeToLoan(loanaccount.id)">
                                  <i [ngbTooltip]="loanaccount.loanType?.value" class="fa fa-group fa-large"></i>
                                </td>
                              }
                              <td class="pointer" (click)="routeToLoan(loanaccount.id)">
                                <span [class.ng-hide]="!loanaccount.timeline?.closedOnDate">{{ loanaccount.timeline?.closedOnDate | dateFormat }}</span>
                              </td>
                            </tr>
                          }</tbody>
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
                        <table class="table table-sm" [class.ng-hide]="!openSaving()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.lastActive' | translate }}</th>
                            <th class="center">{{ 'label.heading.balance' | translate }}</th>
                            <th>Actions</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsActiveRows" [ngTemplateOutletContext]="{ type: 'Savings' }" /></tbody>
                        </table>
                        <table class="table table-sm" [class.ng-hide]="openSaving()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.closedate' | translate }}</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsClosedRows" [ngTemplateOutletContext]="{ type: 'Savings' }" /></tbody>
                        </table>
                      </div>
                      <!-- Collateral Overview -->
                      <div [class.ng-hide]="collateralSize() === 0">
                        <div class="float-end">
                          <span>
                            <button type="button" (click)="viewCollaterals()" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewcollaterals' | translate }}
                            </button>
                          </span>
                        </div>
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.collaterals' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.id' | translate }}</th>
                            <th>{{ 'label.heading.name' | translate }}</th>
                            <th>{{ 'label.heading.quantity' | translate }}</th>
                            <th>{{ 'label.heading.totalValue' | translate }}</th>
                            <th>{{ 'label.heading.totalCollateralValue' | translate }}</th>
                          </tr>
                          @for (collateral of client().clientCollateralManagements ?? []; track $index) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToCollateral(collateral.id)">
                                {{ collateral.id }}
                              </td>
                              <td class="pointer" (click)="routeToCollateral(collateral.name)">{{ collateral.name }}</td>
                              <td class="pointer" (click)="routeToCollateral(collateral.id)">{{ collateral.quantity }}</td>
                              <td class="pointer" (click)="routeToCollateral(collateral.id)">{{ collateral.total }}</td>
                              <td class="pointer center" (click)="routeToCollateral(collateral.id)">{{ collateral.totalCollateral }}</td>
                            </tr>
                          }</tbody>
                        </table>
                      </div>
                      <!-- Fixed deposits overview -->
                      <div [class.ng-hide]="!showFixed()">
                        <div class="float-end">
                          <span [class.ng-hide]="!accounts().savingsAccounts">
                            <button [class.ng-hide]="!openFixed()" type="button" (click)="openFixed.set(!openFixed())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewclosedfixed' | translate }}
                            </button>
                            <button [class.ng-hide]="openFixed()" type="button" (click)="openFixed.set(!openFixed())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewactivefixed' | translate }}
                            </button>
                          </span>
                        </div>
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.fixedaccoverview' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm" [class.ng-hide]="!openFixed()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.lastActive' | translate }}</th>
                            <th class="center">{{ 'label.heading.balance' | translate }}</th>
                            <th>Actions</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsActiveRows" [ngTemplateOutletContext]="{ type: 'Fixed Deposit' }" /></tbody>
                        </table>
                        <table class="table table-sm" [class.ng-hide]="openFixed()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.closedate' | translate }}</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsClosedRows" [ngTemplateOutletContext]="{ type: 'Fixed Deposit' }" /></tbody>
                        </table>
                      </div>
                      <!-- Recurring deposits overview -->
                      <div [class.ng-hide]="!showRecurring()">
                        <div class="float-end">
                          <span [class.ng-hide]="!accounts().savingsAccounts">
                            <button [class.ng-hide]="!openRecurring()" type="button" (click)="openRecurring.set(!openRecurring())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewclosedrecurring' | translate }}
                            </button>
                            <button [class.ng-hide]="openRecurring()" type="button" (click)="openRecurring.set(!openRecurring())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewactiverecurring' | translate }}
                            </button>
                          </span>
                        </div>
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.recurringaccoverview' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm" [class.ng-hide]="!openRecurring()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.lastActive' | translate }}</th>
                            <th class="center">{{ 'label.heading.balance' | translate }}</th>
                            <th>Actions</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsActiveRows" [ngTemplateOutletContext]="{ type: 'Recurring Deposit' }" /></tbody>
                        </table>
                        <table class="table table-sm" [class.ng-hide]="openRecurring()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.savingaccount' | translate }}</th>
                            <th>{{ 'label.heading.closedate' | translate }}</th>
                          </tr>
                          <ng-container [ngTemplateOutlet]="savingsClosedRows" [ngTemplateOutletContext]="{ type: 'Recurring Deposit' }" /></tbody>
                        </table>
                      </div>
                      <div [class.ng-hide]="!accounts().shareAccounts">
                        <div class="float-end">
                          <span [class.ng-hide]="!accounts().shareAccounts">
                            <button [class.ng-hide]="!openShares()" type="button" (click)="openShares.set(!openShares())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewclosedshares' | translate }}
                            </button>
                            <button [class.ng-hide]="openShares()" type="button" (click)="openShares.set(!openShares())" class="btn-primary btn btn-sm">
                              {{ 'label.button.viewactiveshares' | translate }}
                            </button>
                          </span>
                        </div>
                        <div class="span gray-head">
                          <span class="boldlabel">
                            <strong>{{ 'label.heading.sharesaccoverview' | translate }}</strong>
                          </span>
                        </div>
                        <table class="table table-sm" [class.ng-hide]="!openShares()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.shareaccount' | translate }}</th>
                            <th class="center">{{ 'label.heading.approvedshares' | translate }}</th>
                            <th class="center">{{ 'label.heading.pendingforapproval' | translate }}</th>
                            <th>Actions</th>
                          </tr>
                          @for (shareaccount of shareRows(false); track shareaccount.id) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToShareAccount(shareaccount.id)">
                                <i placement="right" [ngbTooltip]="shareaccount.status?.value" class="fa fa-stop {{ shareaccount.status?.code | statusLookup }}"></i>
                                {{ shareaccount.accountNo }}
                              </td>
                              <td class="pointer" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.productName }}</td>
                              <td class="pointer center" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.totalApprovedShares | ngNumber }}</td>
                              <td class="pointer center" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.totalPendingForApprovalShares | ngNumber }}</td>
                              @if (shareaccount.status?.active) {
                                <td class="pointer">
                                  @for (button of savingsActionbuttons; track $index) {
                                    <span>
                                      @if (shareaccount.depositType?.id == button.type) {
                                        <a [ngbTooltip]="'label.' + button.name | translate" [mifosHasPermission]="button.taskPermissionName"
                                          (click)="navigateToSavingsOrDepositAccount(button.name.replace('button.', ''), shareaccount.id)"
                                          class="btn btn-sm btn-xs btn-primary ng-binding"><i class="{{ button.icon }} "></i>
                                        </a>
                                      }
                                    </span>
                                  }
                                </td>
                              }
                              @if (shareaccount.status?.submittedAndPendingApproval) {
                                <td class="pointer">
                                  <a [ngbTooltip]="'label.button.approve' | translate" [mifosHasPermission]="'APPROVE_SHAREACCOUNT'"
                                    [attr.href]="'#/shareaccount/' + shareaccount.id + '/approve'" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-check "></i>
                                  </a>
                                </td>
                              }
                              @if (!shareaccount.status?.submittedAndPendingApproval && !shareaccount.status?.active) {
                                <td class="pointer">
                                  <a [ngbTooltip]="'label.button.undoapproval' | translate" [mifosHasPermission]="'APPROVALUNDO_SHAREACCOUNT'"
                                    [attr.href]="'#/shareaccount/' + shareaccount.id + '/undoapproval'" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-undo "></i>
                                  </a>
                                  <a [ngbTooltip]="'label.button.activate' | translate" [mifosHasPermission]="'ACTIVATE_SHAREACCOUNT'"
                                    [attr.href]="'#/shareaccount/' + shareaccount.id + '/activate'" class="btn btn-sm btn-xs btn-primary ng-binding">
                                    <i class="fa fa-check-circle "></i>
                                  </a>
                                </td>
                              }
                            </tr>
                          }</tbody>
                        </table>
                        <table class="table table-sm" [class.ng-hide]="openShares()">
                          <tbody><tr class="graybg">
                            <th>{{ 'label.heading.accnum' | translate }}</th>
                            <th>{{ 'label.heading.shareaccount' | translate }}</th>
                            <th class="center">{{ 'label.heading.approvedshares' | translate }}</th>
                            <th class="center">{{ 'label.heading.pendingforapproval' | translate }}</th>
                            <th>Actions</th>
                          </tr>
                          @for (shareaccount of shareRows(true); track shareaccount.id) {
                            <tr class="pointer-main">
                              <td class="pointer" (click)="routeToShareAccount(shareaccount.id)">
                                <i [ngbTooltip]="shareaccount.status?.value" class="fa fa-stop {{ shareaccount.status?.code | statusLookup }}"></i>
                                {{ shareaccount.accountNo }}
                              </td>
                              <td class="pointer" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.productName }}</td>
                              <td class="pointer center" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.totalApprovedShares | ngNumber }}</td>
                              <td class="pointer center" (click)="routeToShareAccount(shareaccount.id)">{{ shareaccount.totalPendingForApprovalShares | ngNumber }}</td>
                              <td class="pointer" (click)="routeToShareAccount(shareaccount.id)">
                                <!-- The original binds savingaccount.timeline (undefined in this row), so the cell is always empty. -->
                                <span [class.ng-hide]="!shareaccount.timeline?.closedDate"></span>
                              </td>
                            </tr>
                          }</tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                  <br />
                  <div class="col-sm-3 col-md-3">
                    <div class="img-thumbnail row">
                      <h4 class="px-0"><strong>{{ client().displayName }}</strong></h4>
                      <img [class.ng-hide]="client().imagePresent" src="./images/client-image-placeholder.png" alt="Avatar" class="col-auto px-0" />
                      <img [class.ng-hide]="!client().imagePresent" [attr.src]="image() || null" alt="Avatar" (click)="showPicture()" [attr.title]="'label.zoom' | translate" class="col-auto px-0" />
                      <div class="btn-group-sm center px-0">
                        <button type="button" class="btn btn-primary" (click)="uploadPic()" [mifosHasPermission]="'CREATE_CLIENTIMAGE'"
                          [ngbTooltip]="'label.button.uploadpic' | translate" [attr.uib-tooltip]="'label.button.uploadpic' | translate">
                          <i class="fa fa-upload"></i>
                        </button>
                        <button type="button" class="btn btn-primary" (click)="capturePic()" [mifosHasPermission]="'CREATE_CLIENTIMAGE'"
                          [ngbTooltip]="'label.button.capturepic' | translate" [attr.uib-tooltip]="'label.button.capturepic' | translate">
                          <i class="fa fa-camera"></i>
                        </button>
                        <button type="button" class="btn btn-primary" [class.ng-hide]="!client().imagePresent" (click)="openModal(deletePicTpl)"
                          [mifosHasPermission]="'DELETE_CLIENTIMAGE'" [ngbTooltip]="'label.button.deletepic' | translate" [attr.uib-tooltip]="'label.button.deletepic' | translate">
                          <i class="fa fa-trash-o"></i>
                        </button>
                      </div>
                      <div [class.ng-hide]="!signatureUrl()" class="show-large-picture center px-0" (click)="showSignature()">
                        <a>{{ 'label.showClientSignature' | translate }}</a>
                      </div>
                      <div [class.ng-hide]="signatureUrl()" class="show-large-picture center px-0" (click)="openModal(withoutSignatureTpl, { size: 'lg' })">
                        <a>{{ 'label.showClientSignature' | translate }}</a>
                      </div>
                      <table class="table-minified px-0">
                        <tbody><tr>
                          <th class="table-bold">{{ 'label.input.activationdate' | translate }}</th>
                          <td>
                            <span class="padded-td"
                              >{{ client().timeline?.activatedOnDate | dateFormat
                              }}<span [class.ng-hide]="client().timeline?.activatedOnDate">{{ 'label.notactivated' | translate }}</span></span
                            >
                          </td>
                        </tr>
                        <tr>
                          <th class="table-bold">{{ 'label.heading.memberof' | translate }}</th>
                          <td>
                            <span class="padded-td" [class.ng-hide]="client().groups">{{ 'label.unassigned' | translate }}</span>
                            @for (group of client().groups ?? []; track $index; let last = $last) {
                              <span class="padded-td">
                                <a class="mb-0" [attr.href]="'#/viewgroup/' + group.id">{{ group.name }}</a>&nbsp;<span class="ng-hide">{{
                                  'label.unassigned' | translate
                                }}</span
                                ><span [class.ng-hide]="last">|</span>
                              </span>
                            }
                          </td>
                        </tr>
                        <tr>
                          <th class="table-bold">{{ 'label.input.isStaff' | translate }}</th>
                          <td><span class="padded-td">{{ client().isStaff }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="!client().mobileNo">
                          <th class="table-bold">{{ 'label.input.mobilenumber' | translate }}</th>
                          <td><span class="padded-td">{{ client().mobileNo }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="!client().gender?.name">
                          <th class="table-bold">{{ 'label.input.gender' | translate }}</th>
                          <td><span class="padded-td">{{ client().gender?.name }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="!client().clientType?.name">
                          <th class="table-bold">{{ 'label.input.clienttype' | translate }}</th>
                          <td><span class="padded-td">{{ client().clientType?.name }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="!client().clientClassification?.name">
                          <th class="table-bold">{{ 'label.input.clientclassification' | translate }}</th>
                          <td><span class="padded-td">{{ client().clientClassification?.name }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="!client().dateOfBirth">
                          <th class="table-bold">{{ 'label.input.dateofbirth' | translate }}</th>
                          <td><span class="padded-td">{{ client().dateOfBirth | dateFormat }}</span></td>
                        </tr>
                        <tr [class.ng-hide]="client().status?.value !== 'Closed'">
                          <th class="table-bold">{{ 'label.heading.closedate' | translate }}</th>
                          <td><span class="padded-td">{{ client().timeline?.closedOnDate | dateFormat }}</span></td>
                        </tr>
                        <tr>
                          <th class="whitebg" colspan="2">{{ 'label.heading.performancehistory' | translate }}</th>
                        </tr>
                        <tr>
                          <th>{{ 'label.heading.numofloancycle' | translate }}</th>
                          <td><span class="padded-td">{{ summary()?.loanCycle }}</span></td>
                        </tr>
                        <tr>
                          <th>{{ 'label.lastloanamount' | translate }}</th>
                          <td><span class="padded-td">{{ summary()?.lastLoanAmount | ngNumber }}</span></td>
                        </tr>
                        <tr>
                          <th>{{ 'label.numofactiveloans' | translate }}</th>
                          <td><span class="padded-td">{{ summary()?.activeLoans }}</span></td>
                        </tr>
                        @for (t of totalSavings(); track $index) {
                          <tr>
                            <th>{{ 'label.totalsavings' | translate }}({{ t.code }})</th>
                            <td><span class="padded-td">{{ t.totalSavings | ngNumber }}</span></td>
                          </tr>
                        }
                        <tr>
                          <th>{{ 'label.numofactivesavings' | translate }}</th>
                          <td><span class="padded-td">{{ summary()?.activeSavings }}</span></td>
                        </tr></tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Address -->
              <div class="tab-pane" [class.active]="active() === tab.address">
                <div [class.ng-hide]="!enableAddress()">
                  <button class="btn btn-primary float-end" (click)="routeToAddress()"><i class="icon-plus icon-white"></i>{{ 'label.button.addAddress' | translate }}</button>
                  <br />
                  @for (address of addresses(); track $index) {
                    <table class="table">
                      <thead>
                        <tr class="graybg">
                          <th class="graybg">{{ address.addressType }}</th>
                          <td>
                            <button (click)="changeAddressStatus(address.client_id, address.isActive, address.addressId)" [class.ng-hide]="address.isActive" class="btn btn-primary">
                              {{ 'label.button.enable' | translate }}
                            </button>
                            <button (click)="changeAddressStatus(address.client_id, address.isActive, address.addressId)" [class.ng-hide]="!address.isActive" class="btn btn-primary">
                              {{ 'label.button.disable' | translate }}
                            </button>
                            <button class="btn btn-primary float-end" (click)="routeToEditAddress(address.addressTypeId, address.addressId)">
                              <i class="icon-plus icon-white"></i>{{ 'label.button.edit' | translate }}
                            </button>
                          </td>
                        </tr>
                      </thead>
                      <tbody>
                        @for (f of addressViewFields; track f[0]) {
                          <tr [class.ng-hide]="!view()[f[0]]">
                            <th>{{ f[1] | translate }}</th>
                            <td>{{ address[f[2]] }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  }
                </div>
              </div>

              <!-- Family members -->
              <div class="tab-pane" [class.active]="active() === tab.family">
                <div>
                  <button class="btn btn-primary float-end" (click)="routeToAddFamilyMember()">
                    <i class="icon-plus icon-white"></i>{{ 'label.button.addfamilymember' | translate }}
                  </button>
                  <br />
                  @for (family of families(); track $index) {
                    <table class="table">
                      <thead>
                        <tr class="graybg">
                          <th class="graybg">{{ family.relationship }}</th>
                          <td>
                            <button class="btn btn-primary float-end" (click)="deleteFamilyMember(family.id)">
                              <i class="icon-plus icon-white"></i>{{ 'label.button.delete' | translate }}
                            </button>
                            <button class="btn btn-primary float-end" (click)="editFamilyMember(family.id)">
                              <i class="icon-plus icon-white"></i>{{ 'label.button.edit' | translate }}
                            </button>
                          </td>
                        </tr>
                      </thead>
                      <tbody>
                        @for (f of familyViewFields; track f[1]) {
                          <tr>
                            <th>{{ f[0] | translate }}</th>
                            <td>{{ family[f[1]] }}</td>
                          </tr>
                        }
                        <tr>
                          <th>{{ 'label.input.dateofbirth' | translate }}</th>
                          <td>{{ family.dateOfBirth | dateFormat }}</td>
                        </tr>
                      </tbody>
                    </table>
                  }
                </div>
              </div>

              <!-- Identities -->
              <div class="tab-pane" [class.active]="active() === tab.identities">
                <div class="float-end btn-group">
                  <a [attr.href]="'#/addclientidentifier/' + client().id" class="btn btn-primary" [mifosHasPermission]="'CREATE_CLIENTIDENTIFIER'"
                    ><i class="fa fa-plus "></i>{{ 'label.button.add' | translate }}</a
                  >
                </div>
                <br />
                <table class="table" [class.ng-hide]="!(identitydocuments().length > 0)">
                  <thead>
                    <tr class="graybg">
                      <th>{{ 'label.heading.id' | translate }}</th>
                      <th>{{ 'label.heading.description' | translate }}</th>
                      <th>{{ 'label.heading.type' | translate }}</th>
                      <th>{{ 'label.heading.identitydocuments' | translate }}</th>
                      <th>{{ 'label.heading.status' | translate }}</th>
                      <th>{{ 'label.heading.actions' | translate }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (document of identitydocuments(); track $index; let i = $index) {
                      <tr>
                        <td>{{ document.documentKey }}</td>
                        <td>{{ document.description }}</td>
                        <td>{{ document.documentType?.name }}</td>
                        <td>
                          @for (file of document.documents ?? []; track $index) {
                            <span>
                              {{ file.fileName }}&nbsp;&nbsp;
                              <a target="_blank" [attr.href]="hostUrl + file.docUrl" [mifosHasPermission]="'READ_DOCUMENT'"><i class="fa fa-cloud-download"></i></a>
                            </span>
                          }
                        </td>
                        <td>{{ (document.status ?? '') | translate }}</td>
                        <td>
                          <span>
                            <a [attr.href]="'#/addclientidentifierdocument/' + client().id + '/' + document.id" [mifosHasPermission]="'CREATE_DOCUMENT'"
                              ><i class="fa fa-cloud-upload"></i></a
                            >&nbsp;
                            <a (click)="deleteClientIdentifierDocument(client().id, document.id, i)" [mifosHasPermission]="'DELETE_CLIENTIDENTIFIER'"
                              ><i class="fa fa-times"></i
                            ></a>
                          </span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Documents -->
              <div class="tab-pane" [class.active]="active() === tab.documents">
                <div class="float-end">
                  <a [attr.href]="'#/addclientdocument/' + client().id" class="btn btn-primary" [mifosHasPermission]="'CREATE_DOCUMENT'"
                    ><i class="fa fa-plus "></i> {{ 'label.button.upload' | translate }}</a
                  >
                </div>
                <br />
                <table class="table" [class.ng-hide]="!(clientdocuments().length > 0)">
                  <thead>
                    <tr class="graybg">
                      <th>{{ 'label.heading.name' | translate }}</th>
                      <th>{{ 'label.heading.description' | translate }}</th>
                      <th>{{ 'label.heading.filename' | translate }}</th>
                      <th>{{ 'label.heading.actions' | translate }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (clientdocument of clientdocuments(); track $index; let i = $index) {
                      <tr>
                        <td>{{ clientdocument.name }}</td>
                        <td>{{ clientdocument.description }}</td>
                        <td>{{ clientdocument.fileName }}</td>
                        <td>
                          <a target="_blank" [attr.href]="hostUrl + clientdocument.docUrl"><i class="fa fa-cloud-download"></i></a>&nbsp;
                          <a [class.ng-hide]="!clientdocument.fileIsImage" (click)="previewDocument(clientdocument.docUrl, clientdocument.fileName)"
                            ><i class="fa fa-eye"></i
                          ></a>
                          <a (click)="deleteDocument(clientdocument.id, i)"><i class="fa fa-times"></i></a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
                <div style="padding-left: 25%;">
                  @if (preview()) {
                    <object height="60%" width="70%" [attr.data]="fileUrl()" [attr.type]="fileType()"></object>
                  }
                </div>
              </div>

              <!-- Notes -->
              <div class="tab-pane" [class.active]="active() === tab.notes">
                <br />
                <form class="form">
                  <div class="mb-3 row mx-0">
                    <textarea ng-model="formData.note" rows="1" class="form-control marginbottom0px col-auto px-0" id="textarea" name="note" [attr.placeholder]="'label.input.enternote' | translate"
                      [(ngModel)]="note"></textarea>
                    <div class="notewrapper col-sm-12 col-md-12">
                      <span class="float-end noteaddbuttonwrapper">
                        <button class="btn btn-primary" type="submit" (click)="saveNote()" [mifosHasPermission]="'CREATE_CLIENTNOTE'">
                          {{ 'label.button.add' | translate }}
                        </button>
                      </span>
                    </div>
                  </div>
                </form>
                <br />
                @for (clientNote of sortedNotes(); track $index; let i = $index) {
                  <div>
                    <blockquote>
                      <span class="float-end noteaddbuttonwrapper btn-group">
                        <button class="btn btn-primary" type="submit" (click)="showEditNote(clientNote, i)" [mifosHasPermission]="'CREATE_CLIENTNOTE'">
                          <i class="fa fa-edit"></i>{{ 'label.button.edit' | translate }}
                        </button>
                        <button class="btn btn-danger" (click)="showDeleteNote(clientNote, i)" [mifosHasPermission]="'DELETE_CLIENTNOTE'">
                          <i class="fa fa-trash-o"></i>{{ 'label.button.delete' | translate }}
                        </button>
                      </span>
                      <p>{{ i + 1 }}. {{ clientNote.note }}</p>
                      <small>{{ 'label.createdby' | translate }} :&nbsp;{{ clientNote.createdByUsername }}</small>
                      <small>{{ 'label.createdon' | translate }} :&nbsp;{{ clientNote.createdOn | dateFormat }}</small>
                    </blockquote>
                  </div>
                }
              </div>

              <!-- Credit report -->
              <div class="tab-pane" [class.active]="active() === tab.credit">
                <form class="form">
                  <div class="mb-3">
                    <label>{{ 'label.input.creditbureau' | translate }} <span class="required">*</span>: </label>
                    <select ng-model="creditBureauId" mifosNgOptions chosen="creditbureaus" [mifosChosen]="creditbureaus()" id="orgcreditbureau" [name]="'creditBureauId'" [(ngModel)]="creditBureauId" class="form-select">
                      @for (cb of creditbureaus(); track $index) {
                        <option [ngValue]="cb.creditBureauId">{{ cb.creditBureauSummary }}</option>
                      }
                    </select>
                    <a id="creditcheck" class="btn btn-outline-secondary" (click)="getcreditreport(creditBureauId)">{{ 'label.button.creditcheck' | translate }}</a>
                    <a id="uploadcreditreport" class="btn btn-outline-secondary" (click)="uploadReport(creditBureauId)">{{ 'label.button.upload' | translate }}</a>
                  </div>
                </form>
              </div>

              <!-- Datatables (their panes follow the fixed tabs, as their indices do) -->
              @for (clientdatatable of filteredDatatables(); track $index; let i = $index) {
                <div class="tab-pane" [class.active]="active() === tab.firstDatatable + i">
                  <mifos-api-validate />
                  <div>
                    <div [class.ng-hide]="isClosedClient()" class="btn-group float-end">
                      <a [class.ng-hide]="!dt()?.isData" class="btn btn-danger float-end" (click)="deleteAll(clientdatatable.registeredTableName, client().id)"
                        [mifosHasPermission]="'DELETE_' + clientdatatable.registeredTableName"><i class="fa fa-trash-o "></i>{{ 'label.button.deleteall' | translate }}</a
                      >
                      <a [class.ng-hide]="!dt()?.showAdd" [attr.href]="'#/makedatatableentry/' + clientdatatable.registeredTableName + '/' + client().id + '?fromEntity=client'"
                        class="btn btn-primary" [mifosHasPermission]="'CREATE_' + clientdatatable.registeredTableName"><i class="fa fa-plus "></i>{{ 'label.button.add' | translate }}</a
                      >
                      <a [class.ng-hide]="!dt()?.showEdit" [attr.href]="'#/viewsingledatatableentry/' + clientdatatable.registeredTableName + '/' + client().id + '?mode=edit'"
                        class="btn btn-primary" [mifosHasPermission]="'UPDATE_' + clientdatatable.registeredTableName"><i class="fa fa-edit "></i>{{ 'label.button.edit' | translate }}</a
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
                                <td class="pointer" (click)="viewDataTable(clientdatatable.registeredTableName, data)">{{ row }}</td>
                              }
                            </tr>
                          }
                        </tbody>
                      </table>
                      <table class="table table-bordered width450px" [class.ng-hide]="dt()?.isMultirow">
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
export class ClientViewComponent implements OnInit, OnDestroy {
  readonly clientId = input.required<string>();

  private readonly api = inject(S5Api);
  private readonly nav = inject(AppNav);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly tabs = useTabPersistence('clientTabset');

  readonly tab = TAB;
  readonly hostUrl = currentApiConfig().host;
  readonly savingsActionbuttons = SAVINGS_ACTION_BUTTONS;
  readonly addressViewFields = ADDRESS_VIEW_FIELDS;
  readonly familyViewFields = FAMILY_VIEW_FIELDS;

  readonly client = signal<any>({});
  readonly summary = signal<any>(null);
  readonly accounts = signal<any>({});
  readonly charges = signal<any[]>([]);
  readonly singleButtons = signal<any[]>([]);
  readonly image = signal<string | null>(null);
  readonly signatureUrl = signal<string | null>(null);
  readonly enableAddress = signal(false);
  readonly view = signal<Record<string, boolean>>({});
  readonly addresses = signal<any[]>([]);
  readonly families = signal<any[]>([]);
  readonly identitydocuments = signal<any[]>([]);
  readonly clientdocuments = signal<any[]>([]);
  readonly clientNotes = signal<any[]>([]);
  readonly notesPredicate = signal<string | null>(null);
  readonly clientdatatables = signal<any[]>([]);
  readonly dt = signal<DataTableView | null>(null);
  readonly creditbureaus = signal<any[]>([]);
  readonly totalSavings = signal<{ code: string; totalSavings: number }[]>([]);
  readonly updateDefaultSavings = signal(false);
  readonly showFixed = signal(false);
  readonly showRecurring = signal(false);
  readonly openLoan = signal(true);
  readonly openSaving = signal(true);
  readonly openShares = signal(true);
  readonly openFixed = signal(true);
  readonly openRecurring = signal(true);
  readonly preview = signal(false);
  readonly fileUrl = signal<string | null>(null);
  readonly fileType = signal<string | null>(null);
  readonly largeImage = signal<string | null>(null);
  readonly modalDocId = signal(-1);
  readonly camError = signal<string | null>(null);
  readonly active = signal<number>(0);

  readonly collateralSize = computed(() => (this.client().clientCollateralManagements ?? []).length);
  readonly isClosedClient = computed(() => this.client().status?.value === 'Closed');
  readonly entitySubType = computed(() => this.client().legalForm?.value);
  readonly filteredDatatables = computed(() => this.clientdatatables().filter((d) => d.entitySubType === this.entitySubType()));
  readonly sortedNotes = computed(() => {
    const notes = this.clientNotes();
    return this.notesPredicate() === '-id' ? ngOrderBy(notes, 'id', true) : notes;
  });

  note = '';
  editNoteText = '';
  creditBureauId: unknown = undefined;
  private file: File | null = null;
  private modalRef: NgbModalRef | null = null;
  private noteTarget: { note: any; index: number } | null = null;
  private stream: MediaStream | null = null;
  private picture: string | null = null;
  private loadedTabs = new Set<number>();

  readonly camVideo = viewChild<ElementRef<HTMLVideoElement>>('camVideo');
  readonly deleteSigTpl = viewChild.required<TemplateRef<unknown>>('deleteSigTpl');
  readonly uploadSigTpl = viewChild.required<TemplateRef<unknown>>('uploadSigTpl');
  readonly uploadPicTpl = viewChild.required<TemplateRef<unknown>>('uploadPicTpl');
  readonly capturePicTpl = viewChild.required<TemplateRef<unknown>>('capturePicTpl');
  readonly photoTpl = viewChild.required<TemplateRef<unknown>>('photoTpl');
  readonly signatureTpl = viewChild.required<TemplateRef<unknown>>('signatureTpl');
  readonly editNoteTpl = viewChild.required<TemplateRef<unknown>>('editNoteTpl');
  readonly deleteNoteTpl = viewChild.required<TemplateRef<unknown>>('deleteNoteTpl');

  ngOnInit(): void {
    const id = this.clientId();
    const saved = this.tabs.read();
    this.active.set(saved ?? 0);
    this.tabs.save(this.active());

    this.api.get(['clients', 'template']).pipe(quiet()).subscribe((data: any) => {
      this.enableAddress.set(data.isAddressEnabled === true);
      if (data.isAddressEnabled === true) {
        this.api.get<any[]>(['fieldconfiguration', 'ADDRESS']).pipe(quiet()).subscribe((fields) => {
          const view: Record<string, boolean> = {};
          for (const f of fields ?? []) {
            // ViewClientController reads `isEnabled` only.
            view[f.field] = f.isEnabled === true || f.isEnabled === 'true';
          }
          this.view.set(view);
        });
        this.api.get<any[]>(['client', id, 'addresses']).pipe(quiet()).subscribe((d) => this.addresses.set(d ?? []));
      }
    });
    this.api.get<any[]>(['clients', id, 'familymembers']).pipe(quiet()).subscribe((d) => this.families.set(d ?? []));

    this.api.get(['clients', id]).pipe(quiet()).subscribe((data: any) => {
      this.client.set(data);
      if (data.imagePresent) {
        this.api.text(['clients', id, 'images'], { maxHeight: 150 }).subscribe((img) => this.image.set(img));
      }
      this.loadSignatureUrl();
      const status = data.status?.value;
      let buttons: any[] = [];
      if (CLIENT_STATUS_BUTTONS[status] && status !== 'Assign Staff') {
        buttons = [...CLIENT_STATUS_BUTTONS[status]];
      }
      if ((status === 'Pending' || status === 'Active') && !data.staffId) {
        buttons.push(CLIENT_STATUS_BUTTONS['Assign Staff']);
      }
      this.singleButtons.set(buttons);
      this.api.get<any[]>(['runreports', 'ClientSummary'], { genericResultSet: 'false', R_clientId: id }).pipe(quiet()).subscribe((d) => this.summary.set(d?.[0] ?? null));
      this.api.get<any[]>(['datatables'], { apptable: 'm_client' }).pipe(quiet()).subscribe((d) => {
        this.clientdatatables.set(d ?? []);
        this.onTabSelected(this.active());
      });
    });

    this.api.get(['clients', id, 'accounts']).pipe(quiet()).subscribe((data: any) => {
      for (const loan of data.loanAccounts ?? []) {
        if (loan.status?.value === 'Active' && loan.inArrears) {
          loan.status.value = 'Active in Bad Standing';
        }
      }
      if (data.savingsAccounts) {
        this.updateDefaultSavings.set(data.savingsAccounts.some((s: any) => s.status?.value === 'Active'));
        const totals: { code: string; totalSavings: number }[] = [];
        for (const s of data.savingsAccounts) {
          if (!CLOSED_SAVING.includes(s.status?.code)) {
            const entry = totals.find((t) => t.code === s.currency?.code);
            if (entry) {
              entry.totalSavings = entry.totalSavings + s.accountBalance;
            } else {
              totals.push({ code: s.currency?.code, totalSavings: s.accountBalance });
            }
          }
        }
        this.totalSavings.set(totals);
      }
      for (const s of data.savingsAccounts ?? []) {
        if (s.depositType?.value === 'Recurring Deposit') {
          this.showRecurring.set(true);
        }
        if (s.depositType?.value === 'Fixed Deposit') {
          this.showFixed.set(true);
        }
      }
      this.accounts.set(data);
    });

    this.api.get(['clients', id, 'charges'], { pendingPayment: true }).pipe(quiet()).subscribe((data: any) => this.charges.set(data.pageItems ?? []));
    this.api.get<any[]>(['clients', id, 'notes']).pipe(quiet()).subscribe((d) => this.clientNotes.set(d ?? []));
    this.api.get<any[]>(['CreditBureauConfiguration']).pipe(quiet()).subscribe((d) => this.creditbureaus.set(d ?? []));
    this.onTabSelected(this.active());
  }

  ngOnDestroy(): void {
    this.stopStream();
    this.modalRef?.dismiss();
  }

  // --- tabs ---

  select(index: number, event: Event): void {
    event.preventDefault();
    if (this.active() === index) {
      return;
    }
    this.active.set(index);
    this.tabs.save(index);
    this.loadedTabs.delete(index);
    this.onTabSelected(index);
  }

  private onTabSelected(index: number): void {
    if (this.loadedTabs.has(index)) {
      return;
    }
    if (index === TAB.identities) {
      this.loadedTabs.add(index);
      this.getClientIdentityDocuments();
    } else if (index === TAB.documents) {
      this.loadedTabs.add(index);
      this.getClientDocuments();
    } else if (index >= TAB.firstDatatable) {
      const table = this.filteredDatatables()[index - TAB.firstDatatable];
      if (table) {
        this.loadedTabs.add(index);
        this.dataTableChange(table);
      }
    }
  }

  // --- general tab ---

  loanRows(closed: boolean): any[] {
    const rows = ngOrderBy(this.accounts().loanAccounts ?? [], 'id', true);
    return rows.filter((l) => CLOSED_LOAN.includes(l.status?.code) === closed);
  }

  savingsRows(type: string, closed: boolean): any[] {
    const rows = ngOrderBy(this.accounts().savingsAccounts ?? [], 'id', true);
    return rows.filter((s) => CLOSED_SAVING.includes(s.status?.code) === closed && s.depositType?.value === type);
  }

  shareRows(closed: boolean): any[] {
    const rows = ngOrderBy(this.accounts().shareAccounts ?? [], 'id', true);
    return rows.filter((s) => CLOSED_SHARE.includes(s.status?.code) === closed);
  }

  pathToChargeOverview(): string {
    return '/viewclient/' + this.client().id + '/chargeoverview';
  }

  routeToChargeOverview(): void {
    this.nav.go(this.pathToChargeOverview());
  }

  routeToCharge(chargeId: unknown): void {
    this.nav.go('/viewclient/' + this.client().id + '/charges/' + chargeId);
  }

  routeToLoan(id: unknown): void {
    this.nav.go('/viewloanaccount/' + id);
  }

  routeToSaving(id: unknown, depositTypeCode: string): void {
    if (depositTypeCode === 'depositAccountType.savingsDeposit') {
      this.nav.go('/viewsavingaccount/' + id);
    } else if (depositTypeCode === 'depositAccountType.fixedDeposit') {
      this.nav.go('/viewfixeddepositaccount/' + id);
    } else if (depositTypeCode === 'depositAccountType.recurringDeposit') {
      this.nav.go('/viewrecurringdepositaccount/' + id);
    }
  }

  routeToShareAccount(id: unknown): void {
    this.nav.go('/viewshareaccount/' + id);
  }

  routeToCollateral(id: unknown): void {
    this.nav.go('/viewclient/' + this.clientId() + '/viewclientcollateral/' + id);
  }

  viewCollaterals(): void {
    // The original navigates to '/clients/:id/viewallclientcollaterals', a route that does not exist.
    this.nav.go('/clients/' + this.clientId() + '/viewallclientcollaterals');
  }

  navigateToSavingsOrDepositAccount(eventName: string, accountId: unknown, savingProductType?: unknown): void {
    // eslint-disable-next-line eqeqeq
    const type = savingProductType as number;
    if (eventName === 'deposit') {
      // eslint-disable-next-line eqeqeq
      if (type == 100) this.nav.go('/savingaccount/' + accountId + '/deposit');
      // eslint-disable-next-line eqeqeq
      if (type == 300) this.nav.go('/recurringdepositaccount/' + accountId + '/deposit');
    } else if (eventName === 'withdraw') {
      // eslint-disable-next-line eqeqeq
      if (type == 100) this.nav.go('/savingaccount/' + accountId + '/withdrawal');
      // eslint-disable-next-line eqeqeq
      if (type == 300) this.nav.go('/recurringdepositaccount/' + accountId + '/withdrawal');
    }
  }

  waiveCharge(chargeId: unknown): void {
    // $resource `waive(params, success)` on a POST action: the params object becomes the body (and fills the URL).
    const id = this.clientId();
    this.api.post(['clients', id, 'charges', chargeId as string], { clientId: id, resourceType: chargeId }, { command: 'waive' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  viewstandinginstruction(): void {
    this.nav.go('/liststandinginstructions/' + this.client().officeId + '/' + this.client().id);
  }

  createstandinginstruction(): void {
    this.nav.go('/createstandinginstruction/' + this.client().officeId + '/' + this.client().id + '/fromsavings');
  }

  // --- modals ---

  openModal(tpl: TemplateRef<unknown>, options: { size?: string; windowClass?: string } = {}): void {
    this.modalRef = this.modals.open(tpl, legacyModalOptions({ injector: this.injector, ...options }));
    this.modalRef.result.catch(() => undefined);
  }

  private closeModal(reason: unknown = 'done'): void {
    this.modalRef?.close(reason);
    this.modalRef = null;
  }

  deleteClientConfirm(): void {
    this.api.delete(['clients', this.clientId()]).subscribe({
      next: () => {
        this.closeModal('delete');
        this.nav.go('/clients');
      },
      error: () => undefined,
    });
  }

  unassignConfirm(): void {
    this.api.post(['clients', this.clientId()], { staffId: this.client().staffId }, { command: 'unassignstaff' }).subscribe({
      next: () => {
        this.closeModal('unassign');
        this.nav.reload();
      },
      error: () => undefined,
    });
  }

  pickFile(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  uploadPic(): void {
    this.file = null;
    this.openModal(this.uploadPicTpl());
  }

  uploadPicConfirm(): void {
    if (!this.file) {
      return;
    }
    this.api.upload(['clients', this.clientId(), 'images'], { file: this.file }).subscribe(() => {
      this.closeModal('upload');
      this.nav.reload();
    });
  }

  uploadSig(): void {
    this.file = null;
    this.openModal(this.uploadSigTpl());
  }

  uploadSigConfirm(): void {
    if (!this.file) {
      return;
    }
    this.api
      .upload(['clients', this.clientId(), 'documents'], { name: 'clientSignature', description: 'client signature', file: this.file })
      .subscribe(() => {
        this.closeModal('upload');
        this.nav.reload();
      });
  }

  deleteSig(): void {
    this.modalDocId.set(-1);
    this.api.get<any[]>(['clients', this.clientId(), 'documents']).pipe(quiet()).subscribe((docs) => {
      for (const d of docs ?? []) {
        if (d.name === 'clientSignature') {
          this.modalDocId.set(d.id);
        }
      }
    });
    this.openModal(this.deleteSigTpl());
  }

  deleteSigConfirm(): void {
    this.api.delete(['clients', this.clientId(), 'documents', this.modalDocId()]).subscribe(() => {
      this.closeModal('upload');
      this.nav.reload();
    });
  }

  deletePicConfirm(): void {
    this.api.delete(['clients', this.clientId(), 'images']).subscribe(() => {
      this.closeModal('delete');
      this.nav.reload();
    });
  }

  showPicture(): void {
    this.largeImage.set(null);
    if (this.client().imagePresent) {
      this.api.text(['clients', this.clientId(), 'images'], { maxWidth: 860 }).subscribe((img) => this.largeImage.set(img));
    }
    this.openModal(this.photoTpl(), { size: 'lg' });
  }

  showSignature(): void {
    this.largeImage.set(null);
    const id = this.clientId();
    this.api.get<any[]>(['clients', id, 'documents']).pipe(quiet()).subscribe((docs) => {
      let docId = -1;
      for (const d of docs ?? []) {
        if (d.name === 'clientSignature') {
          docId = d.id;
          this.signatureUrl.set(this.attachmentUrl(docId));
        }
      }
      if (this.signatureUrl() !== null) {
        this.api.text(['clients', id, 'documents', docId, 'attachment'], { tenantIdentifier: currentApiConfig().tenantId }).subscribe({
          next: () => this.largeImage.set(this.signatureUrl()),
          error: () => undefined,
        });
      }
    });
    this.openModal(this.signatureTpl(), { size: 'lg' });
  }

  capturePic(): void {
    this.camError.set(null);
    this.picture = null;
    this.openModal(this.capturePicTpl(), { windowClass: 'modalwidth700' });
    setTimeout(() => this.startCamera());
  }

  private startCamera(): void {
    const video = this.camVideo()?.nativeElement;
    if (!navigator.mediaDevices?.getUserMedia || !video) {
      this.camError.set('Your browser does not support camera access (NotSupportedError)');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((stream) => {
        this.stream = stream;
        video.srcObject = stream;
        this.camError.set(null);
      })
      .catch((err: { message?: string; name?: string }) => {
        if (err !== undefined) {
          this.camError.set(err.message + '(' + err.name + ')');
        }
      });
  }

  takeScreenshot(): void {
    const video = this.camVideo()?.nativeElement;
    if (!video) {
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.width;
    canvas.height = video.height;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, video.width, video.height);
    const imageData = ctx?.getImageData(0, 0, video.width, video.height);
    const snap = document.querySelector<HTMLCanvasElement>('#clientSnapshot');
    if (imageData && snap) {
      snap.getContext('2d')?.putImageData(imageData, 0, 0);
    }
    this.picture = canvas.toDataURL();
  }

  uploadScreenshot(): void {
    if (this.picture === null) {
      return;
    }
    this.api.post(['clients', this.clientId(), 'images'], this.picture).subscribe(() => {
      this.stopStream();
      this.closeModal('upload');
      this.nav.reload();
    });
  }

  cancelCapture(): void {
    this.modalRef?.dismiss('cancel');
    this.stopStream();
  }

  private stopStream(): void {
    this.stream?.getVideoTracks()[0]?.stop();
    this.stream = null;
  }

  private attachmentUrl(docId: number): string {
    return this.hostUrl + this.api.href('clients', this.clientId(), 'documents', docId, 'attachment') + '?tenantIdentifier=' + currentApiConfig().tenantId;
  }

  private loadSignatureUrl(): void {
    this.api.get<any[]>(['clients', this.clientId(), 'documents']).pipe(quiet()).subscribe((docs) => {
      for (const d of docs ?? []) {
        if (d.name === 'clientSignature') {
          this.signatureUrl.set(this.attachmentUrl(d.id));
        }
      }
    });
  }

  // --- address / family ---

  routeToAddress(): void {
    this.nav.go('/address/' + this.clientId());
  }

  changeAddressStatus(id: unknown, status: boolean, addressId: unknown): void {
    this.api.put(['client', id as string, 'addresses'], { isActive: !status, addressId }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  routeToEditAddress(clientId: unknown, addressId: unknown): void {
    this.nav.go('/editAddress/' + clientId + '/' + addressId + '/' + this.clientId());
  }

  deleteFamilyMember(familyId: unknown): void {
    this.api.delete(['clients', this.clientId(), 'familymembers', familyId as string]).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  editFamilyMember(familyId: unknown): void {
    this.nav.go('/editfamilymember/' + this.clientId() + '/' + familyId);
  }

  routeToAddFamilyMember(): void {
    this.nav.go('/addfamilymembers/' + this.clientId());
  }

  // --- identities / documents ---

  getClientIdentityDocuments(): void {
    const id = this.clientId();
    this.api.get<any[]>(['clients', id, 'identifiers']).pipe(quiet()).subscribe((data) => {
      const docs = data ?? [];
      this.identitydocuments.set(docs);
      for (const identifier of docs) {
        this.api.get<any[]>(['client_identifiers', identifier.id, 'documents']).pipe(quiet()).subscribe((files) => {
          if (files?.length > 0) {
            for (const target of this.identitydocuments()) {
              // eslint-disable-next-line eqeqeq
              if (target.id == files[0].parentEntityId) {
                for (const f of files) {
                  f.docUrl = this.docUrl(f);
                }
                target.documents = files;
              }
            }
            this.identitydocuments.set([...this.identitydocuments()]);
          }
        });
      }
    });
  }

  private docUrl(d: any): string {
    return this.api.href(d.parentEntityType, d.parentEntityId, 'documents', d.id, 'attachment') + '?tenantIdentifier=' + currentApiConfig().tenantId;
  }

  getClientDocuments(): void {
    this.api.get<any[]>(['clients', this.clientId(), 'documents']).pipe(quiet()).subscribe((data) => {
      for (const d of data ?? []) {
        d.docUrl = this.docUrl(d);
        const name = (d.fileName ?? '').toLowerCase();
        if (d.fileName && (name.includes('.jpg') || name.includes('.jpeg') || name.includes('.png'))) {
          d.fileIsImage = true;
        }
        if (d.type && String(d.type).toLowerCase().includes('image')) {
          d.fileIsImage = true;
        }
      }
      this.clientdocuments.set(data ?? []);
    });
  }

  deleteDocument(documentId: unknown, index: number): void {
    this.api.delete(['clients', this.clientId(), 'documents', documentId as string]).subscribe({
      next: () => this.clientdocuments.update((docs) => docs.filter((_, i) => i !== index)),
      error: () => undefined,
    });
  }

  previewDocument(url: string, fileName: string): void {
    this.preview.set(true);
    this.fileUrl.set(this.hostUrl + url);
    const name = fileName.toLowerCase();
    if (name.includes('.png')) {
      this.fileType.set('image/png');
    } else if (name.includes('.jpg')) {
      this.fileType.set('image/jpg');
    } else if (name.includes('.jpeg')) {
      this.fileType.set('image/jpeg');
    }
  }

  deleteClientIdentifierDocument(clientId: unknown, entityId: unknown, index: number): void {
    this.api.delete(['clients', clientId as string, 'identifiers', entityId as string]).subscribe({
      next: () => this.identitydocuments.update((docs) => docs.filter((_, i) => i !== index)),
      error: () => undefined,
    });
  }

  // --- datatables ---

  dataTableChange(table: any): void {
    this.api
      .get(['datatables', table.registeredTableName, this.clientId()], { genericResultSet: 'true' })
      .subscribe((data: any) => this.dt.set(toDataTableView(data)));
  }

  deleteAll(apptableName: string, entityId: unknown): void {
    this.api.delete(['datatables', apptableName, entityId as string], { genericResultSet: 'true' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  viewDataTable(registeredTableName: string, data: any): void {
    if (this.dt()?.isMultirow) {
      this.nav.go('/viewdatatableentry/' + registeredTableName + '/' + this.client().id + '/' + data.row[0]);
    } else {
      this.nav.go('/viewsingledatatableentry/' + registeredTableName + '/' + this.client().id);
    }
  }

  // --- notes ---

  saveNote(): void {
    const text = this.note;
    this.api.post(['clients', this.clientId(), 'notes'], { note: text }).subscribe({
      next: (data: any) => {
        this.clientNotes.update((notes) => [{ id: data.resourceId, note: text, createdByUsername: 'test', createdOn: new Date() }, ...notes]);
        this.note = '';
        this.notesPredicate.set('-id');
      },
      error: () => undefined,
    });
  }

  showEditNote(note: any, index: number): void {
    this.noteTarget = { note, index };
    this.editNoteText = '';
    this.openModal(this.editNoteTpl(), { size: 'lg' });
  }

  editNoteConfirm(): void {
    const target = this.noteTarget;
    if (!target) {
      return;
    }
    const text = this.editNoteText;
    this.api.put(['clients', this.clientId(), 'notes', target.note.id], { note: text }).subscribe({
      next: () => {
        target.note.note = text;
        this.clientNotes.set([...this.clientNotes()]);
        this.editNoteText = '';
        this.closeModal();
      },
      error: () => undefined,
    });
  }

  showDeleteNote(note: any, index: number): void {
    this.noteTarget = { note, index };
    this.openModal(this.deleteNoteTpl(), { size: 'lg' });
  }

  deleteNoteConfirm(): void {
    const target = this.noteTarget;
    if (!target) {
      return;
    }
    this.api.delete(['clients', this.clientId(), 'notes', target.note.id]).subscribe({
      next: () => {
        this.closeModal();
        this.clientNotes.update((notes) => notes.filter((n) => n !== target.note));
      },
      error: () => undefined,
    });
  }

  // --- credit bureau ---

  getcreditreport(creditBureauId: unknown): void {
    // eslint-disable-next-line eqeqeq
    if (creditBureauId == 1) {
      this.nav.go('/creditreport/thitsaworkCreditbureau/' + creditBureauId);
    } else {
      alert('Please Select Respective integrated Credit Bureau');
    }
  }

  uploadReport(creditBureauId: unknown): void {
    // eslint-disable-next-line eqeqeq
    if (creditBureauId == 1) {
      this.nav.go('/creditreport/thitsaworkUploadCreditbureau/' + this.clientId() + '/' + creditBureauId);
    }
  }
}
