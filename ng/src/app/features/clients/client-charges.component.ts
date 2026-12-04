import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe } from '../../shared/pipes';
import { StatusLookupPipe, useLegacyFormat } from '../organization/org-shared';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { NgNumberPipe } from './s5-ui';
import { NavigationService } from '../../core/navigation.service';
import { NumberFormatDirective } from '../../shared/number-format.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Route `#/viewclient/:id/addcharge` (S5-R005). Port of addnewclientcharge.html + AddNewClientChargeController.js:
 * charge select (`/clients/:id/charges/template`), charge details from `/charges/:id?template=true`, amount,
 * read-only calculation/time types, due date, and POST /clients/:id/charges.
 */
@Component({
  selector: 'mifos-client-charge-add',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...LEGACY_SELECT, NgOptionsUnknownDirective, FormsModule, TranslatePipe, ApiValidateComponent, DatePopDirective, FormValidateComponent, HasPermissionDirective, NumberFormatDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.button.addcharge' | translate }}</li>
      </ul>

      <form #f="ngForm" name="clientchargeform" novalidate="" class="card" (ngSubmit)="rcSubmit(f)">
        <mifos-api-validate />
        <fieldset class="content">
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.charges' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <select ng-model="formData.chargeId" mifosNgOptions [compareWith]="eq" [(ngModel)]="formData.chargeId" id="chargeId" name="charge" (ngModelChange)="chargeSelected($event)" class="form-select" required>
                <option style="display:none" [ngValue]="undefined">{{ 'label.selectcharge' | translate }}</option>
                @for (charge of chargeOptions(); track charge.id) {
                  <option [ngValue]="charge.id">{{ charge.name + '(' + charge.currency?.name + ')' }}</option>
                }
              </select>
              <mifos-form-validate [control]="f.controls['charge']" [submitted]="attempted()" />
            </div>
          </div>

          <div [class.ng-hide]="!chargeDetails()">
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.amount' | translate }}<span class="required">*</span></label>
              <div class="col-sm-3">
                <input ng-model="formData.amount" id="amount" type="text" name="amount" mifosNumberFormat [(ngModel)]="formData.amount" class="form-control" required />
                <mifos-form-validate [control]="f.controls['amount']" [submitted]="attempted()" />
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.chargecalculation' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="chargeCalculationType" mifosNgOptions [compareWith]="eq" id="chargeCalculationType" [name]="'chargeCalculationType'" [ngModel]="chargeCalculationType()" disabled="disabled" class="form-select">
                  @for (o of chargeDetails()?.chargeCalculationTypeOptions ?? []; track o.id) {
                    <option [ngValue]="o.id">{{ o.value }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.chargetimetype' | translate }}</label>
              <div class="col-sm-3">
                <select ng-model="chargeTimeType" mifosNgOptions [compareWith]="eq" id="chargeTimeType" [name]="'chargeTimeType'" [ngModel]="chargeTimeType()" disabled="disabled" class="form-select">
                  @for (o of chargeDetails()?.chargeTimeTypeOptions ?? []; track o.id) {
                    <option [ngValue]="o.id">{{ o.value }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.dueforcollectedon' | translate }}<span class="required">*</span></label>
              <div class="col-sm-3">
                <input ng-model="date.specificduedate" sort type="text" mifosDatePop name="specificduedate" [(ngModel)]="specificduedate" class="form-control" />
              </div>
            </div>
          </div>

          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
            <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_CLIENTCHARGE'">{{ 'label.button.save' | translate }}</button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientChargeAddComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();
  // eslint-disable-next-line eqeqeq
  readonly eq = (a: unknown, b: unknown): boolean => a == b;

  readonly chargeOptions = signal<any[]>([]);
  readonly chargeDetails = signal<any>(null);
  readonly chargeCalculationType = signal<unknown>(undefined);
  readonly chargeTimeType = signal<unknown>(undefined);
  readonly attempted = signal(false);
  formData: any = {};
  specificduedate: unknown = undefined;

  ngOnInit(): void {
    this.api.get(['clients', this.clientId(), 'charges', 'template']).pipe(quiet()).subscribe((data: any) => this.chargeOptions.set(data.chargeOptions ?? []));
  }

  chargeSelected(id: unknown): void {
    this.api.get(['charges', id as string], { template: 'true' }).pipe(quiet()).subscribe((data: any) => {
      this.chargeCalculationType.set(data.chargeCalculationType?.id);
      this.chargeTimeType.set(data.chargeTimeType?.id);
      this.chargeDetails.set(data);
      this.formData.amount = data.amount;
    });
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.formData.locale = this.fmt.locale();
    this.formData.dateFormat = this.fmt.df();
    if (this.specificduedate) {
      this.formData.dueDate = this.fmt.date(this.specificduedate);
    }
    this.api.post(['clients', this.clientId(), 'charges'], this.formData).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/viewclient/:id/paycharge/:chargeid` (S5-R006). Port of payclientcharge.html + PayClientChargeController.js:
 * amount (outstanding by default), transaction date (today), POST `/clients/:id/charges/:chargeId?command=paycharge`.
 */
@Component({
  selector: 'mifos-client-charge-pay',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [FormsModule,TranslatePipe, ApiValidateComponent, DatePopDirective, FormValidateComponent, HasPermissionDirective, NumberFormatDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/viewclient/">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.button.paycharge' | translate }}</li>
      </ul>
      <form #f="ngForm" name="payclientchargeform" novalidate="" class="card card-body mb-4" (ngSubmit)="rcSubmit(f)">
        <mifos-api-validate />
        <fieldset>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.amount' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="formData.amount" id="amount" type="text" name="amount" [(ngModel)]="formData.amount" class="form-control" mifosNumberFormat required />
              <mifos-form-validate [control]="f.controls['amount']" [submitted]="attempted()" />
            </div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-2">{{ 'label.input.transactiondate' | translate }}<span class="required">*</span></label>
            <div class="col-sm-3">
              <input ng-model="paymentDate" sort type="text" mifosDatePop [name]="'paymentDate'" [(ngModel)]="paymentDate" class="form-control" />
            </div>
          </div>
          <div class="offset-md-3">
            <a id="cancel" [attr.href]="'#/viewclient/' + clientId()" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</a>
            <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'PAY_CLIENTCHARGE'">
              {{ 'label.button.save' | translate }}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class ClientChargePayComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly chargeId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  private readonly fmt = useLegacyFormat();

  readonly attempted = signal(false);
  formData: any = {};
  paymentDate: unknown = new Date();

  ngOnInit(): void {
    this.api.get(['clients', this.clientId(), 'charges', this.chargeId()]).pipe(quiet()).subscribe((data: any) => (this.formData.amount = data.amountOutstanding));
  }

  rcSubmit(form: NgForm): void {
    this.attempted.set(true);
    if (form.invalid) {
      return;
    }
    this.formData.locale = this.fmt.locale();
    this.formData.dateFormat = this.fmt.df();
    if (this.paymentDate) {
      this.formData.transactionDate = this.fmt.date(this.paymentDate);
    }
    this.api.post(['clients', this.clientId(), 'charges', this.chargeId()], this.formData, { command: 'paycharge' }).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}

/**
 * Route `#/viewclient/:clientId/charges/:chargeId` (S5-R007). Port of viewclientcharge.html +
 * ViewClientChargeController.js: charge details, pay/waive/delete actions, transactions with undo.
 */
@Component({
  selector: 'mifos-client-charge-view',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe, NgbTooltip, ApiValidateComponent, HasPermissionDirective, DateFormatPipe, StatusLookupPipe, NgNumberPipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.viewcharge' | translate }}</li>
      </ul>
      <div class="card card-body mb-4">
        @let c = charge();
        <h3 class="bolder">
          <i class="fa fa-stop  {{ !(c?.isWaived || c?.isPaid) | statusLookup }}"></i>&nbsp;&nbsp;{{ c?.name }}
          <div class="btn-group float-end">
            <a [ngbTooltip]="'label.button.paycharge' | translate" [class.ng-hide]="!(!c?.isPaid && !c?.isWaived)" [mifosHasPermission]="'PAY_CLIENTCHARGE'"
              [attr.href]="'#/viewclient/' + clientId() + '/paycharge/' + (c?.id ?? '')" class="btn btn-primary">
              <i class="fa fa-dollar ">{{ 'label.button.pay' | translate }}</i>
            </a>
            &nbsp;
            <a [ngbTooltip]="'label.button.waivecharge' | translate" [class.ng-hide]="!(!c?.isPaid && !c?.isWaived)" [mifosHasPermission]="'WAIVE_CLIENTCHARGE'"
              (click)="waiveCharge()" class="btn btn-primary">
              <i class="fa fa-flag ">{{ 'label.button.waivecharge' | translate }}</i>
            </a>
            <button type="button" (click)="deleteCharge()" [class.ng-hide]="!(!c?.isPaid && !c?.isWaived)" class="btn btn-primary"
              [mifosHasPermission]="'DELETE_CLIENTCHARGE'">
              <i class="fa fa-trash-o"></i>{{ 'label.button.delete' | translate }}
            </button>
          </div>
        </h3>
        <hr />

        <mifos-api-validate />
        <div class="row">
          <div class="col-md-6">
            <table class="table table-bordered table-striped">
              <tbody><tr>
                <td>{{ 'label.heading.currency' | translate }}</td>
                <td>{{ c?.currency?.name }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.chargetimetype' | translate }}</td>
                <td>{{ c?.chargeTimeType?.value }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.chargecalculationtype' | translate }}</td>
                <td>{{ c?.chargeCalculationType?.value }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.dueasof' | translate }}</td>
                <td>{{ c?.dueDate | dateFormat }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.due' | translate }}</td>
                <td>{{ c?.amount | ngNumber }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.paid' | translate }}</td>
                <td>{{ c?.amountPaid | ngNumber }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.waived' | translate }}</td>
                <td>{{ c?.amountWaived | ngNumber }}</td>
              </tr>
              <tr>
                <td>{{ 'label.heading.outstanding' | translate }}</td>
                <td>{{ c?.amountOutstanding | ngNumber }}</td>
              </tr></tbody>
            </table>
          </div>
        </div>
        <div class="row">
          <h3 class="px-0">{{ 'label.heading.transactions' | translate }}</h3>
          <table id="transactionsTable" [class.ng-hide]="!((c?.clientTransactionDatas?.length ?? 0) > 0)" class="table table-sm px-0"><tbody>
            <tr class="graybg">
              <th>{{ 'label.heading.id' | translate }}</th>
              <th>{{ 'label.heading.officeName' | translate }}</th>
              <th>{{ 'label.heading.type' | translate }}</th>
              <th>{{ 'label.heading.transactiondate' | translate }}</th>
              <th>{{ 'label.heading.amount' | translate }}</th>
              <th>{{ 'label.heading.actions' | translate }}</th>
            </tr>
            @for (transaction of c?.clientTransactionDatas ?? []; track $index) {
              <tr [class.strikeoff]="transaction.reversed">
                <td class="pointer">{{ transaction.id }}</td>
                <td class="pointer">{{ transaction.officeName }}</td>
                <td class="pointer">{{ transaction.type?.value }}</td>
                <td class="pointer">{{ transaction.date | dateFormat }}</td>
                <td class="pointer">{{ transaction.amount | ngNumber }}</td>
                <td class="pointer">
                  @if (!transaction.reversed) {
                    <a [ngbTooltip]="'label.button.delete' | translate" [mifosHasPermission]="'UNDOTRANSACTION_CLIENT'" (click)="undoTransaction(transaction.id)"
                      class="btn btn-sm btn-xs btn-primary ng-binding">
                      <i class="fa fa-trash-o"></i>
                    </a>
                  }
                </td>
              </tr>
            }</tbody>
          </table>
        </div>
        <div class="offset-md-5">
          <a id="cancel" [attr.href]="'#/viewclient/' + clientId()" class="btn btn-outline-secondary">{{ 'label.button.back' | translate }}</a>
        </div>
      </div>
    </div>
  `,
})
export class ClientChargeViewComponent implements OnInit {
  readonly clientId = input.required<string>();
  readonly chargeId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly charge = signal<any>(null);

  ngOnInit(): void {
    this.api.get(['clients', this.clientId(), 'charges', this.chargeId()], { associations: 'all' }).pipe(quiet()).subscribe((d) => this.charge.set(d));
  }

  undoTransaction(transactionId: unknown): void {
    const clientId = this.clientId();
    this.api.post(['clients', clientId, 'transactions', transactionId as string], { clientId, transactionId }, { command: 'undo' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  waiveCharge(): void {
    const clientId = this.clientId();
    this.api.post(['clients', clientId, 'charges', this.chargeId()], { clientId, resourceType: this.chargeId() }, { command: 'waive' }).subscribe({
      next: () => this.nav.reload(),
      error: () => undefined,
    });
  }

  deleteCharge(): void {
    this.api.delete(['clients', this.clientId(), 'charges', this.chargeId()], { associations: 'all' }).subscribe({
      next: () => this.nav.go('/viewclient/' + this.clientId()),
      error: () => undefined,
    });
  }
}

/** Route `#/viewclient/:id/chargeoverview` (S5-R008). Port of clientchargeoverview.html + ClientChargesOverviewController.js. */
@Component({
  selector: 'mifos-client-charge-overview',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [TranslatePipe, PaginationComponent, DateFormatPipe, StatusLookupPipe, NgNumberPipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a [attr.href]="'#/viewclient/' + clientId()">{{ 'label.anchor.viewclient' | translate }}</a></li>
        <!-- The original binds the undefined expression label.heading.charges, so this crumb is empty. -->
        <li class="active breadcrumb-item"></li>
      </ul>
      <form novalidate="" class="card card-body mb-4">
        <h3>{{ 'label.heading.charges' | translate }}</h3>
        <hr />
        <table id="chargesTable" [class.ng-hide]="!(charges().length > 0)" class="table table-sm"><tbody>
          <tr class="graybg">
            <th>{{ 'label.heading.name' | translate }}</th>
            <th>{{ 'label.heading.dueasof' | translate }}</th>
            <th>{{ 'label.heading.due' | translate }}</th>
            <th>{{ 'label.heading.paid' | translate }}</th>
            <th>{{ 'label.heading.waived' | translate }}</th>
            <th>{{ 'label.heading.outstanding' | translate }}</th>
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
            </tr>
          }</tbody>
        </table>
        <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="load($event)" />
        <div class="offset-md-5">
          <a id="cancel" [attr.href]="'#/viewclient/' + clientId()" class="btn btn-outline-secondary">{{ 'label.button.back' | translate }}</a>
        </div>
      </form>
    </div>
  `,
})
export class ClientChargeOverviewComponent implements OnInit {
  readonly clientId = input.required<string>();
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);
  readonly perPage = 14;
  readonly charges = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);

  ngOnInit(): void {
    this.load(1);
  }

  load(pageNumber: number): void {
    this.page.set(pageNumber);
    this.api.get(['clients', this.clientId(), 'charges'], { offset: (pageNumber - 1) * this.perPage, limit: this.perPage }).pipe(quiet()).subscribe((data: any) => {
      this.total.set(data.totalFilteredRecords);
      this.charges.set(data.pageItems ?? []);
    });
  }

  routeToCharge(chargeId: unknown): void {
    this.nav.go('/viewclient/' + this.clientId() + '/charges/' + chargeId);
  }
}
