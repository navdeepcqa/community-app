import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Injector, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { openLegacyModal } from '../../../shared/legacy-modal';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { useLegacyFormat } from '../org-shared';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

const V = API_VERSION_PATH;

/** ViewSmsCampaignController.tabsList. */
export const SMS_TABS = [
  { id: 'pending', name: 'Pending SMS', status: 100 },
  { id: 'waiting', name: 'Waiting for Delivery Report', status: 150 },
  { id: 'sent', name: 'Sent SMS', status: 200 },
  { id: 'delivered', name: 'Delivered SMS', status: 300 },
  { id: 'failed', name: 'Failed SMS', status: 400 },
];

type CampaignCommand = 'activate' | 'close' | 'reactivate' | 'delete';

/** activatesmscampaign / closesmscampaign / reactivatesmscampaign / deletesmscampaign dialogs. */
@Component({
  selector: 'mifos-sms-campaign-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, FormValidateComponent, ...LEGACY_SELECT],
  template: `
    <form #f="ngForm" tabindex="-1" ngbAutofocus novalidate="" (submit)="$event.preventDefault()">
      <mifos-api-validate />
      <div class="modal-dialog">
        <div class="modal-header silver">
          <h3 class="bolder">{{ title() | translate }}</h3>
        </div>
        <br />
        @if (command === 'delete') {
          <br />
          <div class="offset-md-4">
            <button class="btn btn-warning" type="button" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
            <button class="btn btn-primary" type="button" (click)="confirm()">{{ 'label.button.confirm' | translate }}</button>
          </div>
        } @else {
          <div class="row mx-0">
            <label class="form-label col-sm-3" [attr.for]="inputId()">{{ dateLabel() | translate }}<span class="required">*</span></label>
            <div class="col-sm-4">
              <input [id]="inputId()" [name]="inputId()" type="text" mifosDatePop [(ngModel)]="date" #d="ngModel" [minDate]="min" [maxDate]="max" class="form-control" required />
            </div>
            <div class="col-sm-4">
              <mifos-form-validate [control]="d.control" [submitted]="submitted" />
            </div>
            <br />
            <br />
            <br />
            <div class="offset-md-4">
              <button class="btn btn-warning" type="button" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
              <button class="btn btn-primary" type="button" (click)="confirm()">{{ 'label.button.confirm' | translate }}</button>
            </div>
          </div>
        }
      </div>
    </form>
  `,
})
export class SmsCampaignDialogComponent {
  readonly modal = inject(NgbActiveModal);
  private readonly http = inject(HttpClient);
  private readonly fmt = useLegacyFormat();
  command: CampaignCommand = 'activate';
  campaignId: string | number = '';
  date: Date | string | null = null;
  /** The dialog buttons sit in a form without `type`, so Confirm also submits it (`$submitted`). */
  submitted = false;
  readonly min = new Date('2000-01-01');
  readonly max = new Date('2050-01-01');

  formName(): string {
    return { activate: 'activatesmsform', close: 'closesmsform', reactivate: 'reactivatesmsform', delete: 'deletesmsform' }[this.command];
  }
  title(): string {
    return {
      activate: 'label.heading.activatesmscampaign',
      close: 'label.heading.closesmscampaign',
      reactivate: 'label.heading.reactivatesmscampaign',
      delete: 'label.heading.deletesmscampaign',
    }[this.command];
  }
  inputId(): string {
    return this.command === 'close' ? 'closureDate' : this.command === 'reactivate' ? 'reActivationDate' : 'activationDate';
  }
  dateLabel(): string {
    return this.command === 'close' ? 'label.input.closuredate' : this.command === 'reactivate' ? 'label.input.reactivationdate' : 'label.input.activationdate';
  }

  confirm(): void {
    this.submitted = true;
    const url = `${V}/smscampaigns/${this.campaignId}`;
    if (this.command === 'delete') {
      this.http.delete(url).subscribe({ next: (r) => this.modal.close(r), error: () => undefined });
      return;
    }
    const key = this.command === 'close' ? 'closureDate' : 'activationDate';
    const body: Record<string, unknown> = { dateFormat: this.fmt.df(), locale: this.fmt.locale() };
    const formatted = this.fmt.date(this.date);
    if (formatted !== undefined) {
      body[key] = formatted;
    }
    const ordered = { [key]: body[key], dateFormat: body['dateFormat'], locale: body['locale'] };
    if (ordered[key] === undefined) {
      delete ordered[key];
    }
    this.http
      .post(url, ordered, { params: new HttpParams().set('command', this.command) })
      .subscribe({ next: (r) => this.modal.close(r), error: () => undefined });
  }
}

/**
 * Route `#/viewsmscampaign/:campaignId` (S2-R034). Port of viewsmscampaign.html + ViewSmsCampaignController.js:
 * uib-tabset markup (Campaign tab + one tab per SMS status when the campaign is not pending), status-dependent
 * Edit/Activate/Close/Reactivate/Delete actions with their dialogs, messages by status with a date range and paging.
 */
@Component({
  selector: 'mifos-sms-campaign-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, HasPermissionDirective, PaginationComponent, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    @let cd = campaign();
    @let status = cd?.campaignStatus?.value;
    <div class="content-container">
      <div>
        <ul class="breadcrumb">
          <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
          <li class="breadcrumb-item"><a href="#/smscampaigns">{{ 'label.anchor.smscampaings' | translate }}</a></li>
          <li class="active breadcrumb-item">{{ cd?.campaignName }}</li>
        </ul>
      </div>
      <mifos-api-validate />
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h3>{{ 'label.heading.viewsmscampaign' | translate }}</h3>
          </div>
          <br />
          <div>
            <ul class="nav nav-tabs">
              <li class="uib-tab nav-item" [class.active]="activeTab() === 'campaign'">
                <a href="" (click)="select('campaign', $event)" class="nav-link" [class.active]="activeTab() === 'campaign'">{{ 'label.heading.campaign' | translate }}</a>
              </li>
              @if (status !== 'Pending') {
                @for (t of tabs; track t.id) {
                  <li class="uib-tab nav-item" [class.active]="activeTab() === t.id" [mifosHasPermission]="'READ_SMS'">
                    <a href="" (click)="select(t.id, $event)" class="nav-link" [class.active]="activeTab() === t.id">{{ t.name }}</a>
                  </li>
                }
              }
            </ul>
            <div class="tab-content">
              <div class="tab-pane" [class.active]="activeTab() === 'campaign'">
                <div class="container row mx-0">
                  <div class="row col-md-12">
                    <h3 class="bolder col-md-12">
                      {{ cd?.campaignName }}
                      <div class="float-end">
                        <div class="btn-group">
                          <a [attr.href]="'#/editsmscampaign/' + (cd?.id ?? '')" class="btn btn-primary" [mifosHasPermission]="'UPDATE_SMSCAMPAIGN'" [class.ng-hide]="status === 'active'"
                            ><i class="icon-edit icon-white"></i>{{ 'label.button.edit' | translate }}</a
                          >
                          <a (click)="open('activate')" class="btn btn-primary" [mifosHasPermission]="'ACTIVATE_SMSCAMPAIGN'" [class.ng-hide]="status !== 'Pending'"
                            ><i class="icon-ok-sign icon-white"></i>{{ 'label.button.activate' | translate }}</a
                          >
                          <a (click)="open('close')" class="btn btn-primary" [mifosHasPermission]="'CLOSE_SMSCAMPAIGN'" [class.ng-hide]="status === 'closed'"
                            ><i class="icon-remove-circle icon-white"></i>{{ 'label.button.close' | translate }}</a
                          >
                          <a (click)="open('reactivate')" class="btn btn-primary" [mifosHasPermission]="'REACTIVATE_SMSCAMPAIGN'" [class.ng-hide]="!(status !== 'Pending' && status !== 'active')"
                            ><i class="icon-repeat icon-white"></i>{{ 'label.button.reactivate' | translate }}</a
                          >
                          <a (click)="open('delete')" class="btn btn-danger" [mifosHasPermission]="'DELETE_SMSCAMPAIGN'" [class.ng-hide]="status !== 'closed'"
                            ><i class="icon-trash icon-white"></i>{{ 'label.button.delete' | translate }}</a
                          >
                        </div>
                      </div>
                      <hr />
                    </h3>
                    <div class="col-md-12">
                      <table class="table table-bordered table-striped">
                        <tbody>
<tr>
                          <td><strong>{{ 'label.heading.campaignname' | translate }}</strong></td>
                          <td>{{ cd?.campaignName }}</td>
                        </tr>
                        <tr>
                          <td><strong>{{ 'label.heading.reportname' | translate }}</strong></td>
                          <td>{{ cd?.reportName }}</td>
                        </tr>
                        <tr>
                          <td><strong>{{ 'label.heading.status' | translate }}</strong></td>
                          <td>{{ status }}</td>
                        </tr>
                        <tr>
                          <td><strong>{{ 'label.heading.triggertype' | translate }}</strong></td>
                          <td>{{ (cd?.triggerType?.value ?? '') | translate }}</td>
                        </tr>
                        <tr>
                          <td><strong>{{ 'label.heading.templatemsg' | translate }}</strong></td>
                          <td>{{ cd?.campaignMessage }}</td>
                        </tr>
                        <tr>
                          <td><strong>{{ 'label.heading.submittedondate' | translate }}</strong></td>
                          <td>{{ cd?.smsCampaignTimeLine?.submittedOnDate | dateFormat }}</td>
                        </tr>
                        @if (cd?.recurrence) {
                          <tr>
                            <td><strong>{{ 'label.heading.recurrence' | translate }}</strong></td>
                            <td>{{ cd?.recurrence }}</td>
                          </tr>
                        }
                        @if (cd?.triggerEntityType) {
                          <tr>
                            <td><strong>{{ 'label.heading.entity' | translate }}</strong></td>
                            <td>{{ cd?.triggerEntityType?.value }}</td>
                          </tr>
                        }
                        @if (cd?.triggerActionType) {
                          <tr>
                            <td><strong>{{ 'label.heading.action' | translate }}</strong></td>
                            <td>{{ cd?.triggerActionType?.value }}</td>
                          </tr>
                        }
</tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
              @if (status !== 'Pending') {
                @for (t of tabs; track t.id) {
                  <div class="tab-pane" [class.active]="activeTab() === t.id">
                    <div class="container row mx-0">
                      <div class="row col-md-12">
                        <h4 class="form-label ng-binding px-0">{{ 'label.heading.daterange' | translate }}</h4>
                        <div class="mb-3 row mx-0 px-0">
                          <label class="form-label col-sm-1" [attr.for]="'fromDate' + t.id">{{ 'label.input.fromdate' | translate }}</label>
                          <div class="col-sm-3">
                            <input class="form-control" [id]="'fromDate' + t.id" name="fromDate" type="text" mifosDatePop [(ngModel)]="fromDate" [attr.placeholder]="'label.input.fromdate' | translate" />
                          </div>
                        </div>
                        <div class="mb-3 row mx-0 px-0">
                          <label class="form-label col-sm-1" [attr.for]="'toDate' + t.id">{{ 'label.input.todate' | translate }}</label>
                          <div class="col-sm-3">
                            <input class="form-control" [id]="'toDate' + t.id" name="toDate" type="text" mifosDatePop [(ngModel)]="toDate" [attr.placeholder]="'label.input.todate' | translate" />
                          </div>
                        </div>
                        <div class="col-sm-2">
                          <a (click)="fetchSMSByStatus(t.status)" class="btn btn-sm btn-primary" [mifosHasPermission]="'READ_SMS'">Search <i class="icon-search icon-white"></i></a>
                        </div>
                        @if (smsList().length === 0) {
                          <div class="px-0"><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /><br /></div>
                        }
                        <div class="col-md-12">
                          <br /><br />
                          <table class="table table-bordered table-striped">
                            <thead>
                              <tr><th>{{ 'label.heading.message' | translate }}</th>
                              <th>{{ 'label.heading.status' | translate }}</th>
                              <th>{{ 'label.heading.mobilenumber' | translate }}</th>
                              <th>{{ 'label.heading.campaignname' | translate }}</th></tr>
                            </thead>
                            <tbody>
                              @for (sms of smsList(); track $index) {
                                <tr>
                                  <td>{{ sms.message }}</td>
                                  <td>{{ sms.status?.value }}</td>
                                  <td>{{ sms.mobileNo }}</td>
                                  <td>{{ sms.campaignName }}</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                          <mifos-pagination [page]="page()" [totalItems]="totalSMS()" [itemsPerPage]="15" (pageChange)="getResultsPage($event)" />
                        </div>
                      </div>
                    </div>
                  </div>
                }
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SmsCampaignViewComponent implements OnInit {
  readonly campaignId = input<string | number | null>(null);
  private readonly http = inject(HttpClient);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  readonly tabs = SMS_TABS;
  readonly campaign = signal<any>(null);
  readonly activeTab = signal('campaign');
  readonly smsList = signal<any[]>([]);
  readonly totalSMS = signal(0);
  readonly page = signal(1);
  fromDate: Date | string | null = null;
  toDate: Date | string | null = null;
  private params: Record<string, string | number> = {};

  ngOnInit(): void {
    this.http.get<any>(`${V}/smscampaigns/${this.campaignId()}`).subscribe((d) => this.campaign.set(d));
  }

  select(tab: string, event: Event): void {
    event.preventDefault();
    if (tab !== this.activeTab()) {
      this.activeTab.set(tab);
      this.smsList.set([]); // select="resetSMSList()"
    }
  }

  fetchSMSByStatus(status: number): void {
    const p: Record<string, string | number> = {
      status,
      offset: 0,
      limit: 15,
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
      campaignId: String(this.campaignId()),
    };
    const from = this.fmt.date(this.fromDate);
    const to = this.fmt.date(this.toDate);
    if (from) {
      p['fromDate'] = from;
    }
    if (to) {
      p['toDate'] = to;
    }
    this.params = p;
    this.page.set(1);
    this.load((d) => {
      this.smsList.set(d.pageItems ?? []);
      this.totalSMS.set(d.totalFilteredRecords ?? 0);
    });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    this.params = { ...this.params, offset: (pageNumber - 1) * 15, limit: 15 };
    this.load((d) => this.smsList.set(d.pageItems ?? []));
  }

  /** smsResource.getByStatus: GET /sms/:campaignId/messageByStatus with the other params as query (sorted). */
  private load(then: (d: any) => void): void {
    const { campaignId, ...query } = this.params;
    let hp = new HttpParams();
    for (const k of Object.keys(query).sort()) {
      hp = hp.set(k, query[k]);
    }
    this.http.get<any>(`${V}/sms/${campaignId}/messageByStatus`, { params: hp }).subscribe(then);
  }

  open(command: CampaignCommand): void {
    const ref = openLegacyModal(this.modals, SmsCampaignDialogComponent, this.injector);
    ref.componentInstance.command = command;
    ref.componentInstance.campaignId = this.campaignId() ?? '';
    ref.result.then(
      () => (command === 'delete' ? this.bridge.navigate('/smscampaigns') : this.bridge.reloadRoute()),
      () => undefined,
    );
  }
}
