import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { API_VERSION_PATH } from '../../core/api-config';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { UserDatePipe } from '../../shared/format/format.pipes';
import { useLegacyFormat } from '../organization/org-shared';
import { MIN_2000 } from './client-form.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api, toParams } from './s5.api';
import { quiet } from './s5-shared';
import { fieldType, updateColumnHeaders } from './s5-forms';
import { NavigationService } from '../../core/navigation.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ActionConfig {
  breadcrumbName: string;
  labelName?: string;
  labelNamereason?: string;
  modelName?: string;
  reasonmodelName?: string;
  showDateField?: boolean;
  showActivationDateField?: boolean;
  reasonField?: boolean;
  staffField?: boolean;
  savingsField?: boolean;
  showNoteField?: boolean;
  showDeleteClient?: boolean;
  taskPermissionName: string;
  /** `commandParam` for `/clients/template` (close/reject/withdraw reasons). */
  reasonsTemplate?: string;
  /** Whether a default reason is preselected (`reject`/`withdraw`; `close` fails before setting one). */
  defaultReason?: boolean;
  /** Load the client for the minimum activation date. */
  loadClientMinDate?: boolean;
  transferDate?: boolean;
  /** Entity datatable checks to collect before the command (`RequestEntities(entity, status)`). */
  entityChecks?: string;
  command?: string;
  /** Delete locale/dateFormat before posting. */
  bare?: boolean;
}

/** The `switch (scope.action)` table of ClientActionsController.js. */
export const ACTIONS: Record<string, ActionConfig> = {
  activate: {
    breadcrumbName: 'label.anchor.activate',
    labelName: 'label.input.activationdate',
    modelName: 'activationDate',
    showActivationDateField: true,
    taskPermissionName: 'ACTIVATE_CLIENT',
    loadClientMinDate: true,
    entityChecks: 'ACTIVATE',
    command: 'activate',
  },
  assignstaff: {
    breadcrumbName: 'label.anchor.assignstaff',
    labelName: 'label.input.staff',
    staffField: true,
    taskPermissionName: 'ASSIGNSTAFF_CLIENT',
    command: 'assignStaff',
    bare: true,
  },
  close: {
    breadcrumbName: 'label.anchor.close',
    labelName: 'label.input.closuredate',
    labelNamereason: 'label.input.closurereason',
    modelName: 'closureDate',
    reasonmodelName: 'closureReasonId',
    reasonField: true,
    showDateField: true,
    reasonsTemplate: 'close',
    taskPermissionName: 'CLOSE_CLIENT',
    entityChecks: 'CLOSE',
    command: 'close',
  },
  delete: { breadcrumbName: 'label.anchor.delete', labelName: 'label.areyousure', showDeleteClient: true, taskPermissionName: 'DELETE_CLIENT' },
  unassignstaff: {
    breadcrumbName: 'label.anchor.activate',
    labelName: 'label.heading.unassignstaff',
    showDeleteClient: true,
    taskPermissionName: 'UNASSIGNSTAFF_CLIENT',
    command: 'unassignstaff',
    bare: true,
  },
  updatedefaultaccount: {
    breadcrumbName: 'label.anchor.updatedefaultaccount',
    labelName: 'label.input.savingsaccount',
    taskPermissionName: 'ALL_FUNCTIONS',
    command: 'updateSavingsAccount',
    bare: true,
  },
  acceptclienttransfer: {
    breadcrumbName: 'label.anchor.acceptclienttransfer',
    showNoteField: true,
    taskPermissionName: 'ACCEPTTRANSFER_CLIENT',
    transferDate: true,
    command: 'acceptTransfer',
    bare: true,
  },
  rejecttransfer: {
    breadcrumbName: 'label.anchor.rejecttransfer',
    showNoteField: true,
    taskPermissionName: 'REJECTTRANSFER_CLIENT',
    transferDate: true,
    command: 'rejectTransfer',
    bare: true,
  },
  undotransfer: {
    breadcrumbName: 'label.anchor.undotransfer',
    showNoteField: true,
    taskPermissionName: 'WITHDRAWTRANSFER_CLIENT',
    transferDate: true,
    command: 'withdrawTransfer',
    bare: true,
  },
  reject: {
    breadcrumbName: 'label.anchor.reject',
    labelName: 'label.input.rejectiondate',
    labelNamereason: 'label.input.rejectionreason',
    modelName: 'rejectionDate',
    reasonmodelName: 'rejectionReasonId',
    reasonField: true,
    showDateField: true,
    reasonsTemplate: 'reject',
    defaultReason: true,
    taskPermissionName: 'REJECT_CLIENT',
    command: 'reject',
  },
  withdraw: {
    breadcrumbName: 'label.anchor.withdraw',
    labelName: 'label.input.withdrawaldate',
    labelNamereason: 'label.input.withdrawalreason',
    modelName: 'withdrawalDate',
    reasonmodelName: 'withdrawalReasonId',
    reasonField: true,
    showDateField: true,
    reasonsTemplate: 'withdraw',
    defaultReason: true,
    taskPermissionName: 'WITHDRAW_CLIENT',
    command: 'withdraw',
  },
  reactivate: {
    breadcrumbName: 'label.anchor.reactivate',
    labelName: 'label.input.reactivationdate',
    modelName: 'reactivationDate',
    showActivationDateField: true,
    taskPermissionName: 'REACTIVATE_CLIENT',
    loadClientMinDate: true,
    command: 'reactivate',
  },
  undoReject: {
    breadcrumbName: 'label.anchor.undoReject',
    labelName: 'label.input.reopeneddate',
    modelName: 'reopenedDate',
    showActivationDateField: true,
    taskPermissionName: 'UNDOREJECT_CLIENT',
    loadClientMinDate: true,
    command: 'undoRejection',
  },
  undoWithdrawn: {
    breadcrumbName: 'label.anchor.undoWithdrawn',
    labelName: 'label.input.reopeneddate',
    modelName: 'reopenedDate',
    showActivationDateField: true,
    taskPermissionName: 'UNDOWITHDRAWAL_CLIENT',
    loadClientMinDate: true,
    command: 'undoWithdrawal',
  },
};

/**
 * Route `#/client/:id/:action` (S5-R010). Port of views/clients/clientactions.html + ClientActionsController.js:
 * one screen for activate, assign/unassign staff, close, reject, withdraw, reactivate, undo reject/withdrawal,
 * update default savings account and the transfer accept/reject/undo actions, with the same fields per action,
 * the angular-wizard steps for entity datatable checks that still need an entry, and the same POST
 * `/clients/:id?command=…` bodies.
 */
@Component({
  selector: 'mifos-client-actions',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, HasPermissionDirective, PrettifyDataTableColumnPipe, UserDatePipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ cfg().breadcrumbName | translate }}</li>
      </ul>
      <div class="wiz-container">
        <div class="row ">
          <div class="col-md-12 ">
            <h3 [class.ng-hide]="steps().length > 1">{{ cfg().breadcrumbName | translate }}</h3>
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
                  ><i class="fa fa-times" [class.ng-hide]="!(s.danger && !s.selected)"></i>{{ i === 0 ? (cfg().breadcrumbName | translate) : s.title }}
                </li>
              }
            </ul>
          </div>
        </div>
        <div class="row ">
          <div class="steps col-md-12">
            <div class="step" [class.current]="steps()[0].selected" [class.done]="steps()[0].completed" [class.ng-hide]="!steps()[0].selected">
              <form name="clientactionform" novalidate="" class="card card-body mb-4" (submit)="$event.preventDefault()">
                <div [class.ng-hide]="!(submittedDatatables().length > 0)" class="alert alert-success" role="alert">
                  @for (table of submittedDatatables(); track $index) {
                    <span><i class="fa fa-check"></i>Entry in \` {{ table }} \` has been made successfully. If the inputs are changed, the datatable entries will be updated.<br /></span>
                  }
                </div>
                <mifos-api-validate />
                <div class="form-group" [class.ng-hide]="!cfg().showDateField">
                  <label class="control-label col-sm-2">{{ (cfg().labelName ?? '') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input ng-model="formData[modelName]" type="text" mifosDatePop [id]="cfg().modelName ?? ''" name="modelName" [(ngModel)]="dateValue" [minDate]="min2000"
                      [maxDate]="restrictDate" class="form-control" />
                  </div>
                </div>
                <div class="form-group" [class.ng-hide]="!cfg().showActivationDateField">
                  <label class="control-label col-sm-2">{{ (cfg().labelName ?? '') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input ng-model="formData[modelName]" type="text" mifosDatePop [id]="cfg().modelName ?? ''" [name]="'modelName2'" [attr.name]="'modelName'" [(ngModel)]="dateValue" [minDate]="mindate()"
                      [maxDate]="restrictDate" class="form-control" />
                  </div>
                </div>
                <div class="form-group" [class.ng-hide]="!cfg().reasonField">
                  <label class="control-label col-sm-2">{{ (cfg().labelNamereason ?? '') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <select ng-model="formData[reasonmodelName]" mifosNgOptions [compareWith]="eq" [id]="cfg().reasonmodelName ?? ''" [name]="'reason'" [(ngModel)]="reasonValue" class="form-control">
                      @for (reason of reasons(); track reason.id) {
                        <option [ngValue]="reason.id">{{ reason.name }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="form-group" [class.ng-hide]="!cfg().staffField">
                  <label class="control-label col-sm-2">{{ (cfg().labelName ?? '') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <select ng-model="formData.staffId" mifosNgOptions [compareWith]="eq" chosen="staffOptions" [mifosChosen]="staffOptions()" id="staffId" [attr.name]="'staffId'" [name]="'staffId'" [(ngModel)]="formData.staffId" class="form-control">
                      @for (staff of staffOptions(); track staff.id) {
                        <option [ngValue]="staff.id">{{ staff.displayName }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="form-group" [class.ng-hide]="!savingsField()">
                  <label class="control-label col-sm-2">{{ (cfg().labelName ?? '') | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <select ng-model="formData.savingsAccountId" mifosNgOptions [compareWith]="eq" id="savingsAccountId" [name]="'savingsAccountId'" [(ngModel)]="formData.savingsAccountId" class="form-control">
                      @for (s of savingAccountOptions(); track s.id) {
                        <option [ngValue]="s.id">{{ s.accountNo + '-' + s.savingsProductName }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="form-group" [class.ng-hide]="!showTransferDate()">
                  <label class="control-label col-sm-2">{{ 'label.heading.transfer.date' | translate }}</label>
                  <div class="col-sm-5">
                    <label class="control-label">{{ transferDate() | userDate }}</label>
                  </div>
                </div>
                <div class="form-group" [class.ng-hide]="!cfg().showNoteField">
                  <label class="control-label col-sm-2" for="note">{{ 'label.heading.notes' | translate }}</label>
                  <div class="col-sm-3">
                    <textarea ng-model="formData.note" rows="2" id="note" [attr.name]="'note'" [name]="'note'" [(ngModel)]="formData.note" class="form-control"></textarea>
                  </div>
                </div>

                <div>
                  <button id="save1" type="button" class="btn btn-primary pull-right" [class.ng-hide]="!isEntityDatatables()" (click)="next()">
                    {{ 'label.button.proceed' | translate }}
                  </button>
                </div>
                <div class="col-md-offset-3" [class.ng-hide]="!(!cfg().showDeleteClient && !isEntityDatatables())">
                  <button id="cancel" type="reset" (click)="cancel()" class="btn btn-default">{{ 'label.button.cancel' | translate }}</button>
                  <button id="save" type="submit" [mifosHasPermission]="cfg().taskPermissionName" class="btn btn-primary" (click)="next()">
                    {{ 'label.button.save' | translate }}
                  </button>
                </div>
              </form>
            </div>
            @for (datatable of datatables(); track $index; let di = $index, last = $last) {
              <div class="step" [class.current]="steps()[di + 1]?.selected" [class.done]="steps()[di + 1]?.completed" [class.ng-hide]="!steps()[di + 1]?.selected">
                <div class="card-content">
                  <form ngNativeValidate class="card form-horizontal well" (submit)="$event.preventDefault()">
                    <div [class.ng-hide]="!(submittedDatatables().length > 0)" class="alert alert-success" role="alert">
                      @for (table of submittedDatatables(); track $index) {
                        <span><i class="fa fa-check"></i>Entry in \` {{ table }} \` has been made successfully. If the inputs are changed, the datatable entries will be updated.<br /></span>
                      }
                    </div>
                    <mifos-api-validate />
                    <fieldset>
                      <legend>{{ datatable.registeredTableName }}</legend>
                      @for (columnHeader of datatable.columnHeaders; track $index; let ci = $index) {
                        <div class="form-group">
                          <label class="control-label col-sm-3"
                            >{{ columnHeader.columnName | prettifyDataTableColumn }}
                            <span [class.ng-hide]="columnHeader.isColumnNullable" class="required">*</span>
                          </label>
                          <div class="col-sm-3">
                            <input [class.ng-hide]="fieldType(columnHeader.columnDisplayType) !== 'TEXT'" type="text" [name]="'t' + di + '_' + ci"
                              [(ngModel)]="entityData[di].data[columnHeader.columnName]" class="form-control" />
                            <!-- In the original the date pickers bind to a property of the "" string, so their value is never sent. -->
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
                          <button id="save4" type="submit" class="btn btn-primary" (click)="next()">
                            {{ 'label.button.proceed' | translate }}
                          </button>
                        </div>
                      }
                      @if (last) {
                        <div class="col-md-offset-5">
                          <button id="cancel" type="reset" (click)="cancel()" class="btn btn-default">{{ 'label.button.cancel' | translate }}</button>
                          <button id="save" type="submit" [mifosHasPermission]="cfg().taskPermissionName" class="btn btn-primary" (click)="next()">
                            {{ 'label.button.save' | translate }}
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
export class ClientActionsComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly action = input<string>('');
  /** `?staffId=` (unassign staff action). */
  readonly staffId = input<string | null>(null);

  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  // eslint-disable-next-line eqeqeq
  readonly eq = (a: unknown, b: unknown): boolean => a == b;

  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;
  readonly fieldType = fieldType;
  readonly cfg = computed<ActionConfig>(() => ACTIONS[this.action()] ?? { breadcrumbName: '', taskPermissionName: 'ALL_FUNCTIONS' });
  readonly reasons = signal<any[]>([]);
  readonly staffOptions = signal<any[]>([]);
  readonly savingAccountOptions = signal<any[]>([]);
  readonly savingsField = signal(false);
  readonly mindate = signal<Date | null>(null);
  readonly transferDate = signal<unknown>(null);
  readonly showTransferDate = signal(false);
  readonly datatables = signal<any[]>([]);
  readonly isEntityDatatables = signal(false);
  readonly submittedDatatables = signal<string[]>([]);
  readonly steps = signal<{ title: string; selected: boolean; completed: boolean; danger: boolean }[]>([
    { title: '', selected: true, completed: false, danger: false },
  ]);

  formData: any = {};
  dateValue: unknown = undefined;
  reasonValue: unknown = undefined;
  entityData: { data: Record<string, unknown> }[] = [];
  unsent: Record<string, unknown> = {};
  private submitStatus: ('save' | 'update')[] = [];
  private entityChecksLoaded = false;

  ngOnInit(): void {
    const cfg = this.cfg();
    const id = this.clientId();
    if (cfg.loadClientMinDate) {
      this.api.get(['clients', id]).pipe(quiet()).subscribe((data: any) => {
        if (data.timeline?.submittedOnDate) {
          const d = new Date(String(data.timeline.submittedOnDate));
          this.mindate.set(isNaN(d.getTime()) ? null : d);
        }
      });
    }
    if (cfg.entityChecks) {
      this.requestEntities('m_client', cfg.entityChecks);
    }
    if (this.action() === 'assignstaff') {
      this.api.get(['clients', id], { template: 'true', staffInSelectedOfficeOnly: true }).pipe(quiet()).subscribe((data: any) => {
        if (data.staffOptions) {
          this.staffOptions.set(data.staffOptions);
          this.formData.staffId = data.staffOptions[0]?.id;
        }
      });
    }
    if (cfg.reasonsTemplate) {
      this.api.get(['clients', 'template'], { commandParam: cfg.reasonsTemplate }).pipe(quiet()).subscribe((data: any) => {
        this.reasons.set(data.narrations ?? []);
        // eslint-disable-next-line eqeqeq
        if (cfg.defaultReason && data.narrations != '') {
          this.reasonValue = data.narrations?.[0]?.id;
        }
      });
    }
    if (this.action() === 'updatedefaultaccount') {
      this.api.get(['clients', id], { template: 'true' }).pipe(quiet()).subscribe((data: any) => {
        if (data.savingAccountOptions) {
          this.savingsField.set(true);
          this.savingAccountOptions.set(data.savingAccountOptions);
          this.formData.savingsAccountId = data.savingAccountOptions[0]?.id;
          if (data.savingsAccountId) {
            this.formData.savingsAccountId = data.savingsAccountId;
          }
        }
      });
    }
    if (cfg.transferDate) {
      // The original always showed the row with the text "null" (its `$resource` result was a truthy object even for an
      // empty response); the row now shows the proposed date, and only when Fineract returns one.
      this.api.get(['clients', id, 'transferproposaldate']).pipe(quiet()).subscribe((date) => {
        if (date) {
          this.transferDate.set(date);
          this.showTransferDate.set(true);
        }
      });
    }
  }

  private requestEntities(entity: string, status: string): void {
    this.api.get(['entityDatatableChecks'], { limit: -1 }).pipe(quiet()).subscribe((response: any) => {
      const names = (response.pageItems ?? []).filter((d: any) => d.entity === entity && d.status?.value === status).map((d: any) => d.datatableName);
      this.entityChecksLoaded = true;
      for (const name of names) {
        this.api.get(['datatables', name, this.clientId()], { genericResultSet: 'true' }).pipe(quiet()).subscribe((data: any) => {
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
            this.datatables.update((tables) => [...tables, data]);
            this.steps.update((steps) => [...steps, { title: name, selected: false, completed: false, danger: false }]);
            this.isEntityDatatables.set(true);
          }
        });
      }
    });
  }

  /** `wz-next`: completes the current step; on the last step the wizard finishes (`on-finish="submitDatatable()"`). */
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

  cancel(): void {
    this.nav.go('/viewclient/' + this.clientId());
  }

  private submitDatatable(): void {
    const tables = this.datatables();
    if (!this.entityChecksLoaded || tables.length === 0) {
      this.submit();
      return;
    }
    const run = (cnt: number): void => {
      if (cnt >= this.entityData.length) {
        this.submit();
        return;
      }
      const entry = this.entityData[cnt];
      Object.assign(entry.data, { dateFormat: this.fmt.df(), locale: this.fmt.locale() });
      const path = ['datatables', tables[cnt].registeredTableName, this.clientId()];
      const query = { genericResultSet: 'true' };
      const request = this.submitStatus[cnt] === 'save' ? this.api.post(path, entry.data, query) : this.api.put(path, entry.data, query);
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

  private submit(): void {
    const cfg = this.cfg();
    const id = this.clientId();
    const body = this.formData;
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    if (cfg.modelName && this.dateValue) {
      body[cfg.modelName] = this.fmt.date(this.dateValue);
    }
    if (cfg.reasonmodelName && this.reasonValue !== undefined) {
      body[cfg.reasonmodelName] = this.reasonValue;
    }
    if (cfg.bare) {
      delete body.locale;
      delete body.dateFormat;
    }
    if (!cfg.command) {
      return;
    }
    const done = (data: any) => this.nav.go('/viewclient/' + data.clientId);
    if (this.action() === 'unassignstaff') {
      this.api.post(['clients', id], { staffId: this.staffId() ?? undefined }, { command: 'unassignstaff' }).subscribe({ next: done, error: () => undefined });
      return;
    }
    if (this.action() === 'rejecttransfer') {
      this.api.post(['clients', id], body, { command: 'rejectTransfer' }).subscribe({
        next: () => this.api.post(['clients', id], {}, { command: 'withdrawTransfer' }).subscribe({ next: done, error: () => undefined }),
        error: () => undefined,
      });
      return;
    }
    this.api.post(['clients', id], body, { command: cfg.command }).subscribe({ next: done, error: () => undefined });
  }
}

/**
 * Route `#/transferclient/:id` (S5-R011). Port of transferclient.html + TransactionClientController.js: destination
 * office (first office preselected), transfer date (today), note, POST `/clients/:id?command=proposeTransfer`.
 */
@Component({
  selector: 'mifos-client-transfer',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.transferclient' | translate }}</li>
      </ul>
      <mifos-api-validate />
      <form ngNativeValidate class="card card-body mb-4" (ngSubmit)="submit()">
        <br />
        <fieldset>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.office' | translate }}:<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="formData.destinationOfficeId" mifosNgOptions [compareWith]="eq" id="destinationOfficeId" [name]="'destinationOfficeId'" [(ngModel)]="formData.destinationOfficeId" class="form-select">
                @for (office of offices(); track office.id) {
                  <option [ngValue]="office.id">{{ office.name }}</option>
                }
              </select>
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.transfer.date' | translate }}:<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="formData.transferDate" id="transferDate" type="text" name="transferDate" mifosDatePop class="form-control paddedbottom10 paddedtop" [(ngModel)]="formData.transferDate"
                [minDate]="min2000" [maxDate]="restrictDate" autocomplete="off" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.notes' | translate }}:</label>
            <div class="col-sm-3">
              <textarea ng-model="formData.note" class="form-control" [attr.name]="'note'" [name]="'note'" [(ngModel)]="formData.note"></textarea>
            </div>
          </div>
          <div class="offset-md-3">
            <a [attr.href]="'#/viewclient/' + clientId()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
            <button id="save" type="submit" [mifosHasPermission]="'PROPOSETRANSFER_CLIENT'" class="btn btn-primary">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientTransferComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  // eslint-disable-next-line eqeqeq
  readonly eq = (a: unknown, b: unknown): boolean => a == b;
  readonly restrictDate = new Date();
  readonly min2000 = MIN_2000;
  readonly offices = signal<any[]>([]);
  formData: any = { transferDate: new Date() };

  ngOnInit(): void {
    this.api.get<any[]>(['offices']).pipe(quiet()).subscribe((data) => {
      this.offices.set(data ?? []);
      this.formData.destinationOfficeId = data?.[0]?.id;
    });
  }

  submit(): void {
    const body = this.formData;
    body.locale = this.fmt.locale();
    body.dateFormat = this.fmt.df();
    body.transferDate = this.fmt.date(body.transferDate);
    this.api.post(['clients', this.clientId()], body, { command: 'proposeTransfer' }).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/clientscreenreport/:clientId` (S5-R009). Port of clientscreenreport.html + ClientScreenReportController.js:
 * the template list (`/templates?entityId=0&typeId=0`), the rendered template (POST `/templates/:id?clientId=`) shown
 * as trusted HTML like `$sce.trustAsHtml`, and Print.
 */
@Component({
  selector: 'mifos-client-screen-report',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/clients">{{ 'label.anchor.clients' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.clientscreenreport' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.clientscreenreport' | translate }}</h4>
          </div>
          <br />
          <div class="span"></div>
          <div class="row">
            <div class="col-sm-3 col-md-3" style="margin: 10px">
              <table class="table">
                <tbody>@for (templateData of templates(); track $index) {
                  <tr [class.graybg]="templateData.id == selectedTemplate()">
                    <td>
                      <a (click)="getClientTemplate(templateData.id)">{{ templateData.name }}</a>
                    </td>
                  </tr>
                }</tbody>
              </table>
            </div>
            <div class="col-sm-8 col-md-8" [class.ng-hide]="!template()" style="margin: 10px">
              <span [innerHTML]="template()"></span>
              <hr />
              <span class="">
                <button type="button" (click)="print()" class="btn btn-primary">
                  <i class="fa fa-print"></i>&nbsp;&nbsp;{{ 'label.button.print' | translate }}
                </button>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClientScreenReportComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  readonly templates = signal<any[]>([]);
  readonly selectedTemplate = signal<unknown>(undefined);
  readonly template = signal<SafeHtml | null>(null);
  private raw = '';

  ngOnInit(): void {
    this.api.get<any[]>(['templates'], { entityId: 0, typeId: 0 }).pipe(quiet()).subscribe((data) => this.templates.set(data ?? []));
  }

  getClientTemplate(templateId: unknown): void {
    this.selectedTemplate.set(templateId);
    this.http
      .post(API_VERSION_PATH + '/templates/' + templateId, {}, { params: toParams({ clientId: this.clientId() }), responseType: 'text' })
      .subscribe((html) => {
        this.raw = html;
        // Same trust decision as the original ($sce.trustAsHtml): templates are authored by administrators.
        this.template.set(this.sanitizer.bypassSecurityTrustHtml(html));
      });
  }

  print(): void {
    const w = window.open('', 'Screen Report', 'height=400,width=600');
    if (!w) {
      return;
    }
    w.document.write('<html><head>');
    w.document.write('</head><body>');
    w.document.write(this.raw);
    w.document.write('</body></html>');
    w.print();
    w.close();
  }
}
