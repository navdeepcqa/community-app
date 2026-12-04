import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { API_VERSION_PATH } from '../../../core/api-config';
import { ApiErrorStore } from '../../../core/api-errors';
import { NavigationService } from '../../../core/navigation.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { cleanBody, useLegacyFormat } from '../org-shared';
import { LEGACY_SELECT } from '../../../shared/legacy-select';
import { PlainElementsDirective } from '../../../shared/plain-elements.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

const V = API_VERSION_PATH;

/** One business-rule (report) parameter, built from `FullParameterList` like the legacy controllers. */
export interface ReportField {
  name: string;
  variable: string;
  label: string;
  displayType: string;
  formatType: string;
  defaultVal: unknown;
  selectOne: string;
  selectAll: string;
  parentParameterName: string | null;
  inputName: string;
  selectOptions?: { id: unknown; name: string }[];
}

/** `{reportSource, parameterType: true, R_reportListing: "'name'"}` row → field (Create/EditSmsCampaignController). */
export function toReportField(row: unknown[]): ReportField {
  return {
    name: row[0] as string,
    variable: row[1] as string,
    label: row[2] as string,
    displayType: row[3] as string,
    formatType: row[4] as string,
    defaultVal: row[5],
    selectOne: row[6] as string,
    selectAll: row[7] as string,
    parentParameterName: row[8] as string | null,
    inputName: 'R_' + row[1],
  };
}

/** AngularJS `$http` params: sorted keys, objects as JSON, undefined/null dropped. */
export function legacyParams(values: Record<string, unknown>): HttpParams {
  let p = new HttpParams();
  for (const key of Object.keys(values).sort()) {
    const v = values[key];
    if (v === undefined || v === null) {
      continue;
    }
    p = p.set(key, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  return p;
}

/**
 * The business-rule parameter machinery both SMS screens share: report selection, dependent selects,
 * `reportParameters` lookup and column headers for the message template.
 */
class ReportParams {
  reqFields: ReportField[] = [];
  readonly reportParams = signal<ReportField[]>([]);
  readonly reportTextParams = signal<ReportField[]>([]);
  readonly reportDateParams = signal<ReportField[]>([]);
  readonly columnHeaders = signal<{ columnName: string }[]>([]);
  smsReportParameters: any[] = [];
  formData: Record<string, any> = { client: {} };

  constructor(private readonly http: HttpClient) {}

  reportSelected(reportName: string | undefined): void {
    this.reqFields = [];
    this.reportParams.set([]);
    this.reportDateParams.set([]);
    this.reportTextParams.set([]);
    this.http
      .get<any>(`${V}/runreports/FullParameterList`, {
        params: legacyParams({ R_reportListing: "'" + reportName + "'", parameterType: true }),
      })
      .subscribe((data) => {
        for (const r of data.data ?? []) {
          const f = toReportField(r.row);
          this.reqFields.push(f);
          if (f.displayType === 'select' && f.parentParameterName == null) {
            this.initParams(f, {});
          } else if (f.displayType === 'date') {
            this.reportDateParams.update((l) => [...l, f]);
          } else if (f.displayType === 'text') {
            this.reportTextParams.update((l) => [...l, f]);
          }
        }
      });
  }

  initParams(f: ReportField, params: Record<string, unknown>): void {
    this.http
      .get<any>(`${V}/runreports/${f.name}`, { params: legacyParams({ ...params, parameterType: true }) })
      .subscribe((data) => {
        const options = (data.data ?? []).map((d: any) => ({ id: d.row[0], name: d.row[1] }));
        const list = this.reportParams();
        const existing = list.find((p) => p.name === f.name);
        if (existing) {
          existing.selectOptions = options;
          this.reportParams.set([...list]);
        } else {
          if (f.selectAll === 'Y') {
            options.push({ id: '-1', name: 'All' });
          }
          f.selectOptions = options;
          this.reportParams.set([...list, f]);
        }
      });
  }

  getDependencies(param: ReportField, reportId: unknown, then?: () => void): void {
    for (const f of this.reqFields) {
      if (f.parentParameterName === param.name) {
        if (f.displayType === 'select') {
          const parent = this.formData[param.inputName];
          if (parent !== undefined) {
            this.initParams(f, { [param.inputName]: String(parent) });
          }
        } else if (f.displayType === 'date') {
          this.reportDateParams.update((l) => [...l, f]);
        }
      }
    }
    this.http.get<any>(`${V}/reports/${reportId}`, { params: legacyParams({ fields: 'reportParameters' }) }).subscribe((data) => {
      this.smsReportParameters = data.reportParameters || [];
      then?.();
    });
  }

  /** CreateSmsCampaignController.parameterValidationErrors. */
  validationErrors(): { field: string; code: string; args: { params: { value: unknown }[] } }[] {
    const errors: { field: string; code: string; args: { params: { value: unknown }[] } }[] = [];
    let start = '';
    let end = '';
    let last: ReportField | undefined;
    for (const p of this.reqFields) {
      last = p;
      const v = this.formData[p.inputName];
      const err = (code: string) => {
        document.getElementById(p.inputName)?.classList.add('validationerror');
        errors.push({ field: p.inputName, code, args: { params: [{ value: p.label }] } });
      };
      if (p.displayType === 'select' && (v === undefined || v == 0)) {
        err('error.message.report.parameter.required');
      } else if (p.displayType === 'date') {
        if (v === undefined || !(v > '')) {
          err('error.message.report.parameter.required');
        }
        if (p.variable === 'startDate') start = v;
        if (p.variable === 'endDate') end = v;
      } else if (p.displayType === 'text' && v === undefined) {
        err('error.message.report.parameter.required');
      }
    }
    if (start > '' && end > '' && start > end && last) {
      errors.push({ field: last.inputName, code: 'error.message.report.incorrect.values.for.date.fields', args: { params: [{ value: last.label }] } });
    }
    return errors;
  }

  /** Report run for the column headers (`runReportsResource.getReport(scope.formData)`). */
  columnHeadersFor(reportName: string): void {
    this.formData['reportSource'] = reportName;
    const { reportSource, ...query } = this.formData;
    this.http.get<any>(`${V}/runreports/${reportSource}`, { params: legacyParams(query) }).subscribe((data) => this.columnHeaders.set(data.columnHeaders ?? []));
  }

  /** buildPreviewParms: `{"variable": value, …}` for the parameters the report declares. */
  previewParams(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const f of this.reqFields) {
      for (const p of this.smsReportParameters) {
        if (f.name === p.parameterName) {
          const raw = this.formData[f.inputName];
          out[f.variable] = typeof raw === 'string' && raw !== '' && !isNaN(Number(raw)) ? Number(raw) : raw;
        }
      }
    }
    return out;
  }
}

/** Wizard step header (angular-wizard 0.4 `wizard.html`). */
interface WizardStep {
  title: string;
  selected: boolean;
  completed: boolean;
  danger: boolean;
}

/**
 * Route `#/createsmscampaign` (S2-R033). Port of createsmscampaign.html + CreateSmsCampaignController.js: the
 * three-step wizard (Campaign → Message → Preview) with the same progress indicator, the business-rule parameters,
 * template column headers, message preview and POST /smscampaigns. `<timepicker>` is kept as an empty element: the
 * legacy app registers no `timepicker` directive (UI Bootstrap 1.x only has `uib-timepicker`), so it renders nothing.
 */
@Component({
  selector: 'mifos-sms-campaign-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, NgbTooltip, ApiValidateComponent, ChosenDirective, DatePopDirective, FormValidateComponent, ...LEGACY_SELECT, PlainElementsDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/smscampaigns">{{ 'label.anchor.smscampaings' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.createcampaign' | translate }}</li>
      </ul>
      <br />
      <div class="card">
        <div class="content">
          <hr />
          <div class="wiz-container">
            <div class="row ">
              <div class="col-md-12 ">
                <h3 class="ng-hide">{{ steps()[0].title | translate }}</h3>
                <ul class="progress-indicator">
                  @for (s of steps(); track $index) {
                    <li
                      (click)="headerClick()"
                      [class.progress-current]="s.selected"
                      [class.progress-todo]="!s.completed && !s.selected"
                      [class.progress-done]="s.completed && !s.selected"
                      [class.progress-danger]="s.danger && !s.selected"
                    >
                      <span class="bubble"></span><i class="fa fa-check" [class.ng-hide]="!(s.completed && !s.selected)"></i
                      ><i class="fa fa-repeat" [class.ng-hide]="!s.selected"></i><i class="fa fa-times" [class.ng-hide]="!(s.danger && !s.selected)"></i
                      >{{ s.title | translate }}
                    </li>
                  }
                </ul>
              </div>
            </div>
            <div class="row ">
              <div class="steps col-md-12">
                <!-- Step 1: campaign -->
                <div class="step" [class.current]="steps()[0].selected" [class.done]="steps()[0].completed" [class.ng-hide]="!steps()[0].selected">
                  <div class="card-header">
                    <div class="card-badge animated flipInX"><span class="icon fa fa-th"></span></div>
                    <div class="card-actions"></div>
                  </div>
                  <div class="card-content">
                    <form #f1="ngForm" name="createsmsform" novalidate="" (ngSubmit)="submit(f1, 0)">
                      <mifos-api-validate />
                      <fieldset>
                        <h3>{{ 'label.heading.messagedetails' | translate }}</h3>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="campaignName">{{ 'label.input.campaignName' | translate }}<span class="required">*</span></label>
                          <div class="col-sm-3">
                            <input ng-model="campaignData.campaignName" type="text" id="campaignName" name="campaignName" [(ngModel)]="c.campaignName" #cn="ngModel" class="form-control" required />
                          </div>
                          <div class="col-sm-3"><mifos-form-validate [control]="cn.control" [submitted]="attempted()[0]" /></div>
                        </div>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="activeCheckbox">{{ 'label.input.isnotification' | translate }}</label>
                          <div class="col-sm-3">
                            <input ng-model="campaignData.isNotification" id="activeCheckbox" name="isNotification" type="checkbox" [(ngModel)]="c.isNotification" />
                          </div>
                        </div>
                        <div class="row mb-3">
                          @if (!c.isNotification) {
                            <label class="col-form-label text-sm-end col-sm-2" for="smsProvider">{{ 'label.input.smsprovider' | translate }} <span class="required">*</span> </label>
                            <div class="col-sm-3">
                              <select ng-model="campaignData.smsProvider" id="smsProvider" name="smsProvider" chosen="providerOptions()" [mifosChosen]="providerOptions()" [(ngModel)]="c.smsProvider" #sp="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.smsProvider' | translate">
                                <option [ngValue]="undefined"></option>
                                @for (o of providerOptions(); track $index) {
                                  <option [ngValue]="o">{{ o.providerName }}</option>
                                }
                              </select>
                            </div>
                            <div class="col-sm-3"><mifos-form-validate [control]="sp.control" [submitted]="attempted()[0]" /></div>
                          }
                        </div>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="triggerType">{{ 'label.input.triggerType' | translate }} <span class="required">*</span> </label>
                          <div class="col-sm-3">
                            <select ng-model="campaignData.triggerType" id="triggerType" name="triggerType" chosen="triggerTypeOptions()" [mifosChosen]="triggerTypeOptions()" [(ngModel)]="c.triggerType" #tt="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.triggerType' | translate" (ngModelChange)="getBusinessRule()">
                              <option [ngValue]="undefined"></option>
                              @for (o of triggerTypeOptions(); track $index) {
                                <option [ngValue]="o">{{ o.value }}</option>
                              }
                            </select>
                          </div>
                          <div class="col-sm-3"><mifos-form-validate [control]="tt.control" [submitted]="attempted()[0]" /></div>
                        </div>
                        @if (c.triggerType?.value === 'Scheduled') {
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2" for="scheduleDate">{{ 'label.input.scheduledate' | translate }}<span class="required">*</span></label>
                            <div class="col-sm-3">
                              <input ng-model="campaignData.recurrenceStartDate" id="scheduleDate" name="scheduleDate" type="text" mifosDatePop [(ngModel)]="c.recurrenceStartDate" #sd="ngModel" [minDate]="today" class="form-control" required readonly />
                            </div>
                            <div class="col-sm-3"><mifos-form-validate [control]="sd.control" [submitted]="attempted()[0]" /></div>
                          </div>
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.scheduletime' | translate }}<span class="required">*</span></label>
                            <div class="col-sm-3">
                              <timepicker id="scheduleTime" name="scheduleTime"></timepicker>
                            </div>
                          </div>
                          <div class="row mb-3">
                            <label class="col-form-label text-sm-end col-sm-2" for="repeats">{{ 'label.input.repeats' | translate }}<span class="required">*</span></label>
                            <div class="col-sm-3">
                              <select ng-model="campaignData.frequency" id="repeats" name="repeats" chosen="frequencyTypeOptions()" [mifosChosen]="frequencyTypeOptions()" [(ngModel)]="c.frequency" class="form-select" required [attr.data-placeholder]="'label.menu.repeats' | translate" (ngModelChange)="selectedPeriod($event)">
                                <option [ngValue]="undefined"></option>
                                @for (o of frequencyTypeOptions(); track $index) {
                                  <option [ngValue]="o.id">{{ o.value }}</option>
                                }
                              </select>
                            </div>
                            <label class="col-form-label text-sm-end col-sm-2" for="repeatsevery">{{ 'label.input.repeatsevery' | translate }}<span class="required">*</span></label>
                            <div class="col-sm-3">
                              <select ng-model="campaignData.repeatsEvery" id="repeatsevery" name="repeatsevery" chosen="repeatsEveryOptions()" [mifosChosen]="repeatsEveryOptions()" [(ngModel)]="c.repeatsEvery" class="form-select" required [attr.data-placeholder]="'label.menu.selectone' | translate">
                                <option [ngValue]="undefined"></option>
                                @for (o of repeatsEveryOptions(); track o) {
                                  <option [ngValue]="o">{{ o }}</option>
                                }
                              </select>
                            </div>
                            <label class="col-form-label text-sm-end col-auto px-0">{{ periodValue() }}</label>
                          </div>
                          @if (c.frequency === 2) {
                            <div class="row mb-3">
                              <label class="col-form-label text-sm-end col-sm-2"></label>
                              @for (o of repeatsOnOptions(); track $index) {
                                <div class="col-sm-1">
                                  <input type="radio" name="repeatsOnDay" [checked]="'' + c.repeatsOnDay === '' + o.id" (change)="c.repeatsOnDay = '' + o.id" [attr.aria-label]="o.value" />
                                  {{ o.value }} <br />
                                </div>
                              }
                            </div>
                          }
                        }
                        <br />
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="businessRule">{{ 'label.input.businessRule' | translate }} <span class="required">*</span></label>
                          <div class="col-sm-4">
                            <select ng-model="campaignData.report" id="businessRule" name="businessRule" chosen="filteredBusinessRules()" [mifosChosen]="filteredBusinessRules()" [(ngModel)]="c.report" #br="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.businessRule' | translate" (ngModelChange)="rp.reportSelected($event?.reportName)">
                              <option [ngValue]="undefined"></option>
                              @for (o of filteredBusinessRules(); track $index) {
                                <option [ngValue]="o">{{ o.reportName }}</option>
                              }
                            </select>&nbsp;
                            <i class="icon-question-sign" [ngbTooltip]="c.report?.reportDescription" container="body"></i>
                          </div>
                          <div class="col-sm-3"><mifos-form-validate [control]="br.control" [submitted]="attempted()[0]" /></div>
                        </div>
                        <h3>{{ 'label.heading.businessRuleParameters' | translate }}</h3>
                        <div class="alert-block">
                          <br />
                          @for (p of rp.reportParams(); track p.name) {
                            <div class="row mb-3 info">
                              <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                              <div class="col-sm-3">
                                <select chosen="p.selectOptions" [mifosChosen]="p.selectOptions" [id]="p.inputName" [name]="p.inputName" [(ngModel)]="rp.formData[p.inputName]" class="form-select input-xlarge" required (ngModelChange)="getDependencies(p)">
                                  <option [ngValue]="undefined">--{{ 'label.menu.selectone' | translate }}--</option>
                                  @for (o of p.selectOptions ?? []; track $index) {
                                    <option [ngValue]="o.id">{{ o.name }}</option>
                                  }
                                </select>
                              </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                            </div>
                          }
                          @for (p of rp.reportTextParams(); track p.name) {
                            <div class="row mb-3 info">
                              <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                              <div class="col-sm-3">
                                <input [id]="p.inputName" [name]="p.inputName" type="text" [(ngModel)]="rp.formData[p.inputName]" class="form-control" required />
                              </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                            </div>
                          }
                          @for (p of rp.reportDateParams(); track p.name) {
                            <div class="row mb-3 info">
                              <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                              <div class="col-sm-3">
                                <input [id]="p.inputName" [name]="p.inputName" type="text" mifosDatePop [(ngModel)]="rp.formData[p.inputName]" class="form-control" required />
                              </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                            </div>
                          }
                        </div>
                        <hr />
                        <div class="float-end">
                          <button id="save1" type="submit" class="btn btn-primary" (click)="getColumnHeaders()">
                            {{ 'label.button.proceed' | translate }}
                          </button>
                        </div>
                      </fieldset>
                    </form>
                  </div>
                </div>
                <!-- Step 2: message -->
                <div class="step" [class.current]="steps()[1].selected" [class.done]="steps()[1].completed" [class.ng-hide]="!steps()[1].selected">
                  <div class="card-header">
                    <div class="card-badge animated flipInX"><span class="icon fa fa-th"></span></div>
                    <h2>{{ 'label.heading.message' | translate }}</h2>
                    <div class="card-actions"></div>
                  </div>
                  <div class="card-content">
                    <form #f2="ngForm" name="documentdetailsform" novalidate="" (ngSubmit)="submit(f2, 1)">
                      <mifos-api-validate />
                      <fieldset>
                        <div class="row mb-3">
                          <label class="col-form-label text-sm-end col-sm-2" for="campaignMessage">{{ 'label.input.campaignMessage' | translate }} <span class="required">*</span> </label>
                          <div class="col-sm-8">
                            <textarea ng-model="campaignData.campaignMessage" placeholder="Type message here maximum length is 480" maxLength="480" rows="5" name="campaignMessage" id="campaignMessage" [(ngModel)]="c.campaignMessage" #cm="ngModel" class="form-control" required></textarea>
                            <mifos-form-validate [control]="cm.control" [submitted]="attempted()[1]" />
                          </div>
                        </div>
                        <h3>{{ 'label.heading.templateparameters' | translate }}</h3>
                        @for (h of rp.columnHeaders(); track $index; let last = $last) {
                          <span
                            ><strong
                              ><a class="reportColumns" style="cursor:pointer" (click)="buildMessageTemplate(h.columnName)">{{ h.columnName }}</a>
                              @if (!last) {
                                <a class="reportColumns">, </a>
                              }
                            </strong></span
                          >
                        }
                        <br />
                        <hr />
                        <div class="float-end">
                          <button id="save2" type="submit" class="btn btn-primary" (click)="previewMessage()">{{ 'label.button.proceed' | translate }}</button>
                        </div>
                      </fieldset>
                    </form>
                  </div>
                </div>
                <!-- Step 3: preview -->
                <div class="step" [class.current]="steps()[2].selected" [class.done]="steps()[2].completed" [class.ng-hide]="!steps()[2].selected">
                  <div class="card-header">
                    <div class="card-badge animated flipInX"><span class="icon fa fa-th"></span></div>
                    <h2>{{ 'label.heading.preview' | translate }}</h2>
                    <div class="card-actions"></div>
                  </div>
                  <div class="card-content">
                    <form #f3="ngForm" name="confirmationform" novalidate="" (ngSubmit)="submit(f3, 2)">
                      <mifos-api-validate />
                      <fieldset>
                        <div class="table-responsive">
                          <table class="table table-bordered card-table">
                            <tbody>
<tr>
                              <td colspan="4">
                                <strong>{{ 'label.heading.details' | translate }}</strong>
                              </td>
                            </tr>
                            <tr>
                              <td>{{ 'label.heading.campaignname' | translate }}</td>
                              <td>{{ c.campaignName }}</td>
                            </tr>
                            <tr>
                              <td>{{ 'label.heading.smsProvider' | translate }}</td>
                              <td colspan="3">{{ c.smsProvider?.providerName }}</td>
                            </tr>
                            <tr>
                              <td>{{ 'label.heading.businessRule' | translate }}</td>
                              <td colspan="3">{{ c.report?.reportName }}</td>
                            </tr>
                            <tr>
                              <td>{{ 'label.heading.campaignMessage' | translate }}</td>
                              <td colspan="3">{{ preview() }}</td>
                            </tr>
</tbody>
                          </table>
                        </div>
                        <div class="row mb-3">
                          <div class="float-end px-0 ms-auto">
                            <button id="save3" type="submit" name="createCampaign" class="btn btn-primary">
                              {{ 'label.button.proceed' | translate }}
                            </button>
                          </div>
                        </div>
                      </fieldset>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SmsCampaignCreateComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly nav = inject(NavigationService);
  private readonly errors = inject(ApiErrorStore);
  private readonly fmt = useLegacyFormat();
  readonly rp = new ReportParams(this.http);
  readonly today = new Date();
  readonly steps = signal<WizardStep[]>([
    { title: 'label.heading.campaign', selected: true, completed: false, danger: false },
    { title: 'label.heading.message', selected: false, completed: false, danger: false },
    { title: 'label.heading.preview', selected: false, completed: false, danger: false },
  ]);
  readonly attempted = signal([false, false, false]);
  readonly triggerTypeOptions = signal<any[]>([]);
  readonly providerOptions = signal<any[]>([]);
  readonly frequencyTypeOptions = signal<any[]>([]);
  readonly filteredBusinessRules = signal<any[]>([]);
  readonly repeatsEveryOptions = signal<string[]>([]);
  readonly repeatsOnOptions = signal<any[]>([]);
  readonly periodValue = signal('');
  /** The preview text once the preview call returned (`scope.previewMessage` becomes a string). */
  readonly preview = signal<string>('');
  private businessRules: any[] = [];
  private weekDays: any[] = [];
  private paramValues: Record<string, unknown> = {};
  /** scope.campaignData. */
  c: any = { campaignMessage: '', isNotification: false, time: this.initialTime() };

  private initialTime(): Date {
    const now = new Date();
    return new Date(0, 0, 0, now.getHours(), now.getMinutes(), now.getSeconds());
  }

  ngOnInit(): void {
    this.http.get<any>(`${V}/smscampaigns/template`).subscribe({
      next: (d) => {
        this.triggerTypeOptions.set(d.triggerTypeOptions ?? []);
        this.providerOptions.set(d.smsProviderOptions ?? []);
        this.businessRules = d.businessRulesOptions ?? [];
        this.frequencyTypeOptions.set(d.frequencyTypeOptions ?? []);
        this.weekDays = d.weekDays ?? [];
      },
      error: () => undefined,
    });
  }

  headerClick(): void {
    // angular-wizard goTo(step, true) after the first run: marks the current step as danger and stays.
    this.steps.update((s) => s.map((x) => (x.selected ? { ...x, danger: true, completed: false } : x)));
  }

  getBusinessRule(): void {
    const triggered = this.businessRules.filter((r) => r.reportSubType === 'Triggered');
    const other = this.businessRules.filter((r) => r.reportSubType !== 'Triggered');
    this.filteredBusinessRules.set(this.c.triggerType?.value === 'Triggered' ? triggered : other);
  }

  selectedPeriod(period: number): void {
    if (period === 1) {
      this.repeatsEveryOptions.set(['1', '2', '3']);
      this.periodValue.set('day(s)');
    } else if (period === 2) {
      this.repeatsEveryOptions.set(['1', '2', '3']);
      this.periodValue.set('week(s)');
      this.c.repeatsOnDay = '1';
      this.repeatsOnOptions.set(this.weekDays);
    } else if (period === 3) {
      this.periodValue.set('month(s)');
      this.repeatsEveryOptions.set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']);
    } else if (period === 4) {
      this.periodValue.set('year(s)');
      this.repeatsEveryOptions.set(['1', '2', '3', '4', '5']);
    }
  }

  getDependencies(p: ReportField): void {
    this.rp.getDependencies(p, this.c.report?.reportId);
  }

  getColumnHeaders(): void {
    const errors = this.rp.validationErrors();
    // Legacy `scope.errorDetails = []` on the controller scope shadows the page's earlier API error.
    this.errors.set({ status: null, details: errors.length ? [errors] : [] });
    if (!errors.length && !this.c.report) {
      // Legacy: `scope.campaignData.report.reportName` throws a TypeError before any request when no rule is chosen.
      return;
    }
    if (errors.length) {
      return;
    }
    for (const f of this.rp.reqFields) {
      if (f.displayType === 'none') {
        this.rp.formData[f.inputName] = -1;
      }
    }
    this.rp.columnHeadersFor(this.c.report?.reportName);
  }

  buildMessageTemplate(name: string): void {
    this.c.campaignMessage += ' ' + '{{' + name + '}}';
  }

  previewMessage(): void {
    this.paramValues = { ...this.rp.previewParams(), reportName: this.rp.formData['reportSource'] };
    this.http
      .post<any>(`${V}/smscampaigns/preview`, { message: this.c.campaignMessage, paramValue: this.paramValues })
      .subscribe({ next: (d) => this.preview.set(d.campaignMessage), error: () => undefined });
  }

  /** rc-submit: only a valid form submits; steps 1–2 go to the next step, step 3 creates the campaign. */
  submit(form: NgForm, index: number): void {
    this.attempted.update((a) => a.map((v, i) => (i === index ? true : v)));
    if (form.invalid) {
      return;
    }
    if (index < 2) {
      this.steps.update((s) =>
        s.map((x, i) => (i === index ? { ...x, selected: false, completed: true } : i === index + 1 ? { ...x, selected: true } : x)),
      );
      return;
    }
    let scheduled: string | undefined;
    if (this.c.triggerType?.value === 'Scheduled' && this.c.recurrenceStartDate instanceof Date) {
      const d = new Date(this.c.recurrenceStartDate);
      d.setHours(this.c.time.getHours(), this.c.time.getMinutes(), this.c.time.getSeconds());
      scheduled = this.fmt.date(d, this.fmt.df() + ' HH:mm:ss');
    }
    const body = cleanBody(
      {
        providerId: this.c.smsProvider != null ? this.c.smsProvider.id : null,
        triggerType: this.c.triggerType?.id,
        campaignName: this.c.campaignName,
        campaignType: this.c.isNotification === false ? 1 : 2,
        message: this.c.campaignMessage,
        dateFormat: this.fmt.df(),
        locale: this.fmt.locale(),
        submittedOnDate: this.fmt.date(new Date()),
        recurrenceStartDate: scheduled,
        dateTimeFormat: this.fmt.df() + ' HH:mm:ss',
        frequency: this.c.frequency,
        interval: this.c.repeatsEvery,
        repeatsOnDay: this.c.repeatsOnDay,
        isNotification: this.c.isNotification,
        runReportId: this.c.report?.reportId,
        paramValue: this.paramValues,
      },
      ['providerId'],
    );
    this.http.post<{ resourceId: number }>(`${V}/smscampaigns`, body).subscribe({
      next: (d) => this.nav.go('/viewsmscampaign/' + d.resourceId),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/editsmscampaign/:campaignId` (S2-R035). Port of editsmscampaign.html + EditSmsCampaignController.js: the
 * campaign settings shown read-only, the stored business-rule parameters prefilled, message and template columns
 * editable, PUT /smscampaigns/:id then back to the campaign view.
 */
@Component({
  selector: 'mifos-sms-campaign-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, ...LEGACY_SELECT, PlainElementsDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/smscampaigns">{{ 'label.anchor.smscampaings' | translate }}</a></li>
        <li class="breadcrumb-item"><a [attr.href]="'#/viewsmscampaign/' + (c.id ?? '')">{{ c.campaignName }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.editcampaign' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h3>{{ 'label.heading.editsmscampaign' | translate }}</h3>
          </div>
          <br />
          <form #f="ngForm" name="editsmsform" novalidate="" (ngSubmit)="submit(f)">
            <mifos-api-validate />
            <fieldset>
              <h3>{{ 'label.heading.messagedetails' | translate }}</h3>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="campaignName">{{ 'label.input.campaignName' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <input type="text" id="campaignName" name="campaignName" [value]="c.campaignName ?? ''" class="form-control" disabled />
                </div>
                <div class="col-sm-3"></div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="campaigntype">{{ 'label.input.campaignType' | translate }} <span class="required">*</span> </label>
                <div class="col-sm-3">
                  <select ng-model="campaignData.campaignType" id="campaigntype" name="campaigntype" chosen="campaignTypeOptions()" [mifosChosen]="campaignTypeOptions()" [ngModel]="c.campaignType" class="form-select" [attr.data-placeholder]="'label.menu.campaignType' | translate" disabled>
                    <option [ngValue]="undefined"></option>
                    @for (o of campaignTypeOptions(); track $index) {
                      <option [ngValue]="o.id">{{ o.value }}</option>
                    }
                  </select>
                </div>
                <div class="col-sm-3"></div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="activeCheckbox">{{ 'label.input.isnotification' | translate }}</label>
                <div class="col-sm-3">
                  <input id="activeCheckbox" name="isNotification" type="checkbox" [checked]="c.isNotification" disabled />
                </div>
              </div>
              <div class="row mb-3" [class.ng-hide]="c.isNotification !== false">
                <label class="col-form-label text-sm-end col-sm-2" for="smsProvider">{{ 'label.input.smsprovider' | translate }} <span class="required">*</span> </label>
                <div class="col-sm-3">
                  <select ng-model="campaignData.smsProvider" id="smsProvider" name="smsProvider" chosen="providerOptions()" [mifosChosen]="providerOptions()" [ngModel]="c.smsProvider" class="form-select" [attr.data-placeholder]="'label.menu.smsProvider' | translate" disabled>
                    <option [ngValue]="undefined"></option>
                    @for (o of providerOptions(); track $index) {
                      <option [ngValue]="o.id">{{ o.providerName }}</option>
                    }
                  </select>
                </div>
                <div class="col-sm-3"></div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="triggerType">{{ 'label.input.triggerType' | translate }} <span class="required">*</span> </label>
                <div class="col-sm-3">
                  <select ng-model="campaignData.triggerType" id="triggerType" name="triggerType" chosen="triggerTypeOptions()" [mifosChosen]="triggerTypeOptions()" [ngModel]="c.triggerType" class="form-select" [attr.data-placeholder]="'label.menu.triggerType' | translate" disabled>
                    <option [ngValue]="undefined"></option>
                    @for (o of triggerTypeOptions(); track $index) {
                      <option [ngValue]="o.id">{{ o.value }}</option>
                    }
                  </select>
                </div>
                <div class="col-sm-3"></div>
              </div>
              @if (c.triggerType === 2) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2" for="scheduleDate">{{ 'label.input.scheduledate' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <input id="scheduleDate" name="scheduleDate" type="text" [value]="c.recurrenceStartDate ?? ''" class="form-control" disabled />
                  </div>
                  <div class="col-sm-3"></div>
                </div>
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.scheduletime' | translate }}<span class="required">*</span></label>
                  <div class="col-sm-3">
                    <timepicker id="scheduleTime" name="scheduleTime"></timepicker>
                  </div>
                </div>
              }
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="businessRule">{{ 'label.input.businessRule' | translate }} <span class="required">*</span> </label>
                <div class="col-sm-3">
                  <select ng-model="campaignData.report" id="businessRule" name="businessRule" chosen="businessRuleOptions()" [mifosChosen]="businessRuleOptions()" [ngModel]="c.report" class="form-select" [attr.data-placeholder]="'label.menu.businessRule' | translate" disabled>
                    <option [ngValue]="undefined"></option>
                    @for (o of businessRuleOptions(); track $index) {
                      <option [ngValue]="o.reportId">{{ o.reportName }}</option>
                    }
                  </select>
                </div>
                <div class="col-sm-3"></div>
              </div>
              <div class="alert-block">
                <br />
                @for (p of rp.reportParams(); track p.name) {
                  <div class="row mb-3 info">
                    <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                    <div class="col-sm-3">
                      <select chosen="p.selectOptions" [mifosChosen]="p.selectOptions" [id]="p.inputName" [name]="p.inputName" [ngModel]="rp.formData[p.inputName]" class="form-select input-xlarge" disabled>
                        <option [ngValue]="undefined">--{{ 'label.menu.selectone' | translate }}--</option>
                        @for (o of p.selectOptions ?? []; track $index) {
                          <option [ngValue]="'' + o.id">{{ o.name }}</option>
                        }
                      </select>
                    </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                  </div>
                }
                @for (p of rp.reportTextParams(); track p.name) {
                  <div class="row mb-3 info">
                    <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input [id]="p.inputName" [name]="p.inputName" type="text" [value]="rp.formData[p.inputName] ?? ''" class="form-control" disabled />
                    </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                  </div>
                }
                @for (p of rp.reportDateParams(); track p.name) {
                  <div class="row mb-3 info">
                    <label class="col-form-label text-sm-end col-sm-2" [attr.for]="p.inputName">{{ p.label | translate }} <span class="required">*</span></label>
                    <div class="col-sm-3">
                      <input [id]="p.inputName" [name]="p.inputName" type="text" [value]="rp.formData[p.inputName] ?? ''" class="form-control" disabled />
                    </div>
                              <!-- the legacy form-validate here never compiles (parse error in its expression), so both messages always show -->
                              <span class="col-auto px-0"><small class="error">{{ 'label.requirefield' | translate }}</small><small class="required error">{{ 'label.mustbenumeric' | translate }}</small></span>
                  </div>
                }
                <hr />
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="campaignMessage">{{ 'label.input.campaignMessage' | translate }} <span class="required">*</span> </label>
                <div class="col-sm-8">
                  <textarea ng-model="campaignData.campaignMessage" placeholder="Type message here maximum length is 480" maxLength="480" rows="5" name="campaignMessage" id="campaignMessage" [(ngModel)]="c.campaignMessage" class="form-control"> </textarea>
                </div>
              </div>
              <h3>{{ 'label.heading.templateparameters' | translate }}</h3>
              @for (h of rp.columnHeaders(); track $index; let last = $last) {
                <span
                  ><strong
                    ><a class="reportColumns" style="cursor:pointer" (click)="buildMessageTemplate(h.columnName)">{{ h.columnName }}</a>
                    @if (!last) {
                      <a class="reportColumns">, </a>
                    }
                  </strong></span
                >
              }
              <br />
              <hr />
              <div class="">
                <button id="save2" type="submit" class="btn btn-primary">{{ 'label.button.proceed' | translate }}</button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class SmsCampaignEditComponent implements OnInit {
  readonly campaignId = input<string | number | null>(null);
  private readonly http = inject(HttpClient);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  readonly rp = new ReportParams(this.http);
  readonly triggerTypeOptions = signal<any[]>([]);
  readonly campaignTypeOptions = signal<any[]>([]);
  readonly providerOptions = signal<any[]>([]);
  readonly businessRuleOptions = signal<any[]>([]);
  c: any = {};
  private paramValues: any;

  ngOnInit(): void {
    this.http.get<any>(`${V}/smscampaigns/${this.campaignId()}`).subscribe((d) => {
      this.c.id = d.id;
      this.c.campaignName = d.campaignName;
      this.c.campaignMessage = d.campaignMessage;
      this.c.smsProvider = d.providerId ? d.providerId : null;
      this.c.isNotification = d.isNotification;
      this.c.triggerType = d.triggerType?.id;
      this.c.campaignType = d.campaignType?.id;
      this.c.report = d.runReportId;
      this.c.reportName = d.reportName;
      this.rp.reportSelected(d.reportName);
      try {
        this.paramValues = d.paramValue ? JSON.parse(d.paramValue) : undefined;
      } catch {
        this.paramValues = undefined;
      }
      const from = new Date(d.recurrenceStartDate);
      this.c.recurrenceStartDate = this.fmt.date(from);
      const t = new Date(from.getTime());
      this.c.time = new Date(0, 0, 0, t.getHours(), t.getMinutes(), t.getSeconds());
      if (this.paramValues !== undefined) {
        for (const [k, v] of Object.entries(this.paramValues)) {
          this.rp.formData['R_' + k] = String(v);
        }
      }
    });
    this.http.get<any>(`${V}/smscampaigns/template`).subscribe({
      next: (d) => {
        this.triggerTypeOptions.set(d.triggerTypeOptions ?? []);
        this.campaignTypeOptions.set(d.campaignTypeOptions ?? []);
        this.providerOptions.set(d.smsProviderOptions ?? []);
        this.businessRuleOptions.set(d.businessRulesOptions ?? []);
      },
      error: () => undefined,
    });
  }

  /** `ng-init="getDependencies(reportParam)"` runs once per select parameter as it appears, then reads the headers. */
  private readonly seen = new Set<string>();
  private readonly initParams = effect(() => {
    for (const p of this.rp.reportParams()) {
      if (!this.seen.has(p.name)) {
        this.seen.add(p.name);
        untracked(() => this.rp.getDependencies(p, this.c.report, () => this.rp.columnHeadersFor(this.c.reportName)));
      }
    }
  });

  buildMessageTemplate(name: string): void {
    this.c.campaignMessage += ' ' + '{{' + name + '}}';
  }

  submit(f: NgForm): void {
    if (f.invalid) {
      return;
    }
    let scheduled: string | undefined;
    if (this.c.triggerType === 2) {
      const d = new Date(this.c.recurrenceStartDate);
      d.setHours(this.c.time.getHours(), this.c.time.getMinutes(), this.c.time.getSeconds());
      scheduled = this.fmt.date(d, this.fmt.df() + ' HH:mm:ss');
    }
    const body = cleanBody(
      {
        providerId: this.c.smsProvider,
        triggerType: this.c.triggerType,
        campaignName: this.c.campaignName,
        campaignType: this.c.campaignType,
        message: this.c.campaignMessage,
        dateFormat: this.fmt.df(),
        locale: this.fmt.locale(),
        recurrenceStartDate: scheduled,
        dateTimeFormat: this.fmt.df() + ' HH:mm:ss',
        runReportId: this.c.report,
        paramValue: this.paramValues,
        isNotification: this.c.isNotification,
      },
      ['providerId'],
    );
    this.http.put(`${V}/smscampaigns/${this.campaignId()}`, body).subscribe({
      next: () => this.nav.go('/viewsmscampaign/' + this.campaignId()),
      error: () => undefined,
    });
  }
}
