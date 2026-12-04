import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { useLegacyFormat } from '../org-shared';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Route `#/bulkloan` (S2-R016). Port of bulkloan.html + BulkLoanReassignmentController.js: office → from officer →
 * that officer's client and group loans as checkboxes, to-officer list without the from-officer, POST
 * /loans/loanreassignment and reload.
 */
@Component({
  selector: 'mifos-bulk-loan',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, DatePopDirective, HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.bulkloanreassignment' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.heading.bulkloanreassignment' | translate }}</h4>
          </div>
          <br />
          <form (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="office">{{ 'label.input.office' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <select name="office" id="office" class="form-select" chosen="offices()" [mifosChosen]="offices()" [(ngModel)]="officeIdTemp" (ngModelChange)="getOfficers($event)">
                    @if (officeIdTemp === unset) {
                      <option [ngValue]="unset" legacyUnknown></option>
                    }
                    <option [ngValue]="null">{{ 'label.selectoffice' | translate }}</option>
                    @for (o of offices(); track o.id) {
                      <option [ngValue]="o.id">{{ o.name }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="assignmentDate">
                  {{ 'label.input.assignmentdate' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input ng-model="first.date" id="assignmentDate" name="assignmentDate" type="text" mifosDatePop [(ngModel)]="date" class="form-control" required />
                </div>
              </div>
              <div class="row mb-3" [class.ng-hide]="!officerChoice()">
                <label class="col-form-label text-sm-end col-sm-2" for="fromLoanOfficerId">{{ 'label.input.fromloanofficer' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <select ng-model="formData.fromLoanOfficerId" id="fromLoanOfficerId" name="fromLoanOfficerId" class="form-select" chosen="officers()" [mifosChosen]="officers()" [(ngModel)]="fromLoanOfficerId" (ngModelChange)="getOfficerClients($event)">
                    <option [ngValue]="null">{{ 'label.selectone' | translate }}</option>
                    @for (o of officers(); track o.id) {
                      <option [ngValue]="o.id">{{ o.displayName }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="toLoanOfficerId">{{ 'label.input.toloanofficer' | translate }}<span class="required">*</span></label>
                <div class="col-sm-3">
                  <select ng-model="formData.toLoanOfficerId" id="toLoanOfficerId" name="toLoanOfficerId" class="form-select" chosen="toOfficers()" [mifosChosen]="toOfficers()" [(ngModel)]="toLoanOfficerId">
                    <option [ngValue]="null">{{ 'label.selectone' | translate }}</option>
                    @for (o of toOfficers(); track o.id) {
                      <option [ngValue]="o.id">{{ o.displayName }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="container row mx-0">
                <div class="col-sm-6 col-md-6">
                  <div class="row mb-3" [class.ng-hide]="!clients()">
                    <table class="px-0">
                      <thead>
                        <tr><th>{{ 'label.heading.clients' | translate }}</th></tr>
                      </thead>
                      <tbody>
                        @for (client of clients() ?? []; track $index) {
                          <tr>
                            <td>
                              <table>
                                <tbody>
<tr>
                                  <td><strong>{{ client.displayName }}</strong></td>
                                </tr>
                                @for (loan of client.loans ?? []; track loan.id) {
                                  <tr>
                                    <td>
                                      <input class="float-start" type="checkbox" [name]="'loan' + loan.id" [(ngModel)]="accounts[loan.id]" [attr.aria-label]="loan.productName + '(' + loan.accountNo + ')'" />&nbsp;&nbsp;{{ loan.productName }}({{ loan.accountNo }})
                                    </td>
                                  </tr>
                                }
</tbody>
                              </table>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
                <div class="col-sm-6 col-md-6">
                  <table [class.ng-hide]="!groups()">
                    <thead>
                      <tr><th>{{ 'label.heading.groups' | translate }}</th></tr>
                    </thead>
                    <tbody>
                      @for (group of groups() ?? []; track $index) {
                        <tr>
                          <td>
                            <table>
                              <tbody>
<tr>
                                <td><strong>{{ group.displayName }}</strong></td>
                              </tr>
                              @for (loan of group.loans ?? []; track loan.id) {
                                <tr>
                                  <td>
                                    <input class="float-start" type="checkbox" [name]="'gloan' + loan.id" [(ngModel)]="accounts[loan.id]" [attr.aria-label]="loan.productName + '(' + loan.accountNo + ')'" />&nbsp;&nbsp;{{ loan.productName }}({{ loan.accountNo }})
                                  </td>
                                </tr>
                              }
</tbody>
                            </table>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
              <div class="offset-md-3">
                <a href="#/organization">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button type="submit" class="btn btn-primary" [mifosHasPermission]="'BULKREASSIGN_LOAN'">{{ 'label.button.save' | translate }}</button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class BulkLoanComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  private readonly base = API_VERSION_PATH + '/loans/loanreassignment';
  readonly offices = signal<any[]>([]);
  readonly officers = signal<any[]>([]);
  readonly toOfficers = signal<any[]>([]);
  readonly clients = signal<any[] | null>(null);
  readonly groups = signal<any[] | null>(null);
  readonly officerChoice = signal(false);
  /** `scope.officeIdTemp = {}` matches no option, so AngularJS shows its empty "unknown" option until a pick. */
  readonly unset = {};
  officeIdTemp: number | null | object = this.unset;
  fromLoanOfficerId: number | null = null;
  toLoanOfficerId: number | null = null;
  date: Date | string | null = new Date();
  accounts: Record<string, boolean> = {};

  ngOnInit(): void {
    this.http.get<any[]>(API_VERSION_PATH + '/offices').subscribe((d) => this.offices.set(d));
  }

  getOfficers(officeId: number | null | object): void {
    this.officerChoice.set(true);
    const params = typeof officeId !== 'number' ? undefined : new HttpParams().set('officeId', officeId);
    this.http.get<any>(`${this.base}/template`, { params }).subscribe((d) => this.officers.set(d.loanOfficerOptions ?? []));
  }

  getOfficerClients(fromId: number | null): void {
    const to = [...this.officers()];
    // eslint-disable-next-line eqeqeq
    const index = to.findIndex((o) => o.id == fromId);
    to.splice(index, 1);
    this.toOfficers.set(to);
    let params = new HttpParams();
    if (fromId !== null) {
      params = params.set('fromLoanOfficerId', fromId);
    }
    if (typeof this.officeIdTemp === 'number') {
      params = params.set('officeId', this.officeIdTemp);
    }
    this.http.get<any>(`${this.base}/template`, { params }).subscribe((d) => {
      this.clients.set(d.accountSummaryCollection?.clients ?? null);
      this.groups.set(d.accountSummaryCollection?.groups ?? null);
    });
  }

  submit(): void {
    const loans = Object.entries(this.accounts)
      .filter(([, v]) => v === true)
      .map(([k]) => k);
    const body: Record<string, unknown> = {};
    if (this.fromLoanOfficerId !== null) {
      body['fromLoanOfficerId'] = this.fromLoanOfficerId;
    }
    if (this.toLoanOfficerId !== null) {
      body['toLoanOfficerId'] = this.toLoanOfficerId;
    }
    Object.assign(body, { assignmentDate: this.fmt.date(this.date), dateFormat: this.fmt.df(), locale: this.fmt.locale(), loans });
    this.http.post(this.base, body).subscribe({ next: () => this.bridge.reloadRoute(), error: () => undefined });
  }
}
