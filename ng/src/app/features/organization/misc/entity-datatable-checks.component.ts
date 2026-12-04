import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { openLegacyModal } from '../../../shared/legacy-modal';
import { PaginationComponent } from '../../../shared/pagination.component';
import { objectMatches } from '../cashmgmt/tellers.component';
import { useSearchCriteria } from '../org-shared';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

const BASE = API_VERSION_PATH + '/entityDatatableChecks';

/** `createentitydatatablecheck.html` + CreateDataTableCheckCtrl. */
@Component({
  selector: 'mifos-create-datatable-check',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, FormValidateComponent, ...LEGACY_SELECT],
  template: `
    <form #f="ngForm" name="createdatatablecheckform" tabindex="-1" ngbAutofocus novalidate="" (submit)="$event.preventDefault()">
      <mifos-api-validate />
      <div class="modal-dialog">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.createdatatablecheck' | translate }}</h3>
        </div>
        <br />
        <div class="modal-body">
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-3" for="checkEntity">{{ 'label.input.entity' | translate }}<span class="required">*</span></label>
            <div class="col-sm-5">
              <select ng-model="checkForm.entity" id="checkEntity" name="checkEntity" chosen="entities()" [mifosChosen]="entities()" [(ngModel)]="form.entity" #ent="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.entity' | translate" (ngModelChange)="updateDependencies()">
                <option [ngValue]="undefined"></option>
                @for (e of entities(); track e) {
                  <option [ngValue]="e">{{ e | translate }}</option>
                }
              </select>
            </div>
            <div class="col-sm-3"><mifos-form-validate [control]="ent.control" [submitted]="false" /></div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-3" for="checkStatus">{{ 'label.input.status' | translate }}<span class="required">*</span></label>
            <div class="col-sm-5">
              <select ng-model="checkForm.status" id="checkStatus" name="checkStatus" chosen="statusList()" [mifosChosen]="statusList()" [(ngModel)]="form.status" #st="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.status' | translate">
                <option [ngValue]="undefined"></option>
                @for (s of statusList(); track s.code) {
                  <option [ngValue]="s.code">{{ s.name }}</option>
                }
              </select>
            </div>
            <div class="col-sm-3"><mifos-form-validate [control]="st.control" [submitted]="false" /></div>
          </div>
          <div class="row mb-3">
            <label class="col-form-label text-sm-end col-sm-3" for="checkDatatable">{{ 'label.input.datatable' | translate }}<span class="required">*</span></label>
            <div class="col-sm-5">
              <select ng-model="checkForm.datatableName" id="checkDatatable" name="checkDatatable" chosen="filteredDatatables()" [mifosChosen]="filteredDatatables()" [(ngModel)]="form.datatableName" #dt="ngModel" class="form-select" required [attr.data-placeholder]="'label.menu.datatable' | translate">
                <option [ngValue]="undefined"></option>
                @for (d of filteredDatatables(); track d.dataTableName) {
                  <option [ngValue]="d.dataTableName">{{ d.dataTableName }}</option>
                }
              </select>
            </div>
            <div class="col-sm-3"><mifos-form-validate [control]="dt.control" [submitted]="false" /></div>
          </div>
          @if (form.entity === 'm_loan' || form.entity === 'm_savings_account') {
            <div class="row mb-3">
              <label class="col-form-label text-sm-end col-sm-3" for="checkProduct">{{ 'label.input.product' | translate }}<span class="required">*</span></label>
              <div class="col-sm-5">
                <select ng-model="checkForm.productId" id="checkProduct" name="checkProduct" chosen="products()" [mifosChosen]="products()" [(ngModel)]="form.productId" class="form-select" required [attr.data-placeholder]="'label.menu.product' | translate">
                  <option [ngValue]="undefined"></option>
                  @for (p of products(); track p.id) {
                    <option [ngValue]="p.id">{{ p.name }}</option>
                  }
                </select>
              </div>
              <div class="col-sm-3"><mifos-form-validate [control]="st.control" [submitted]="false" /></div>
            </div>
          }
          <div class="offset-md-4">
            <button class="btn btn-outline-secondary" type="button" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
            <button class="btn btn-primary" type="button" (click)="create()">{{ 'label.button.create' | translate }}</button>
          </div>
        </div>
      </div>
    </form>
  `,
})
export class CreateDatatableCheckComponent implements OnInit {
  readonly modal = inject(NgbActiveModal);
  private readonly http = inject(HttpClient);
  readonly entities = signal<string[]>([]);
  readonly statusList = signal<any[]>([]);
  readonly filteredDatatables = signal<any[]>([]);
  readonly products = signal<any[]>([]);
  private template: any = {};
  form: { entity?: string; status?: number; datatableName?: string; productId?: number } = {};

  ngOnInit(): void {
    this.http.get<any>(`${BASE}/template`).subscribe((d) => {
      this.template = d;
      this.entities.set(d.entities ?? []);
    });
  }

  updateDependencies(): void {
    const t = this.template;
    this.filteredDatatables.set((t.datatables ?? []).filter((d: any) => d.entity !== null && d.entity !== undefined && d.entity === this.form.entity));
    const map: Record<string, [any[], any[]]> = {
      m_client: [t.statusClient, []],
      m_loan: [t.statusLoans, t.loanProductDatas],
      m_group: [t.statusGroup, []],
      m_savings_account: [t.statusSavings, t.savingsProductDatas],
    };
    const [status, products] = map[this.form.entity ?? ''] ?? [[], []];
    this.statusList.set(status ?? []);
    this.products.set(products ?? []);
  }

  create(): void {
    const body: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this.form)) {
      if (v !== undefined && v !== null) {
        body[k] = v;
      }
    }
    this.http.post(BASE, body).subscribe({ next: (r) => this.modal.close(r), error: () => undefined });
  }
}

/** `deleteentitydatatablecheck.html` + DeleteDataTableCheckCtrl. */
@Component({
  selector: 'mifos-delete-datatable-check',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, ApiValidateComponent],
  template: `
    <form name="deletedatatablecheck" tabindex="-1" ngbAutofocus novalidate="" (submit)="$event.preventDefault()">
      <mifos-api-validate />
      <div class="modal-dialog">
        <div class="modal-header silver">
          <h3 class="bolder">{{ 'label.heading.deleteentitydatatablecheck' | translate }}</h3>
        </div>
        <br />
        <div class="offset-md-4">
          <button class="btn btn-outline-secondary" type="button" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
          <button class="btn btn-primary" type="button" (click)="remove()">{{ 'label.button.confirm' | translate }}</button>
        </div>
      </div>
    </form>
  `,
})
export class DeleteDatatableCheckComponent {
  readonly modal = inject(NgbActiveModal);
  private readonly http = inject(HttpClient);
  checkId: number | null = null;

  remove(): void {
    this.http.delete(`${BASE}/${this.checkId}`).subscribe({ next: (r) => this.modal.close(r), error: () => undefined });
  }
}

/** Route `#/entitydatatablechecks` (S2-R036). Port of entitydatatablechecks.html + EntityDatatableChecksController.js. */
@Component({
  selector: 'mifos-entity-datatable-checks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, HasPermissionDirective, PaginationComponent, ...LEGACY_SELECT],
  template: `
    <div class="col-md-12">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.entitydatatablechecks' | translate }}</li>
      </ul>
      <div class="card card-body mb-4">
        <input
          [ngModel]="filterText()"
          (ngModelChange)="filterText.set($event)"
          type="text"
          class="span form-control"
          (keyup)="onFilter()"
          [attr.placeholder]="'label.input.filterbyname' | translate"
          [attr.aria-label]="'label.input.filterbyname' | translate"
        />
        <a (click)="createDatatableCheck()" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_ENTITY_DATATABLE_CHECK'"
          ><i class="fa fa-plus"></i>&nbsp;&nbsp;{{ 'label.button.createdatatablecheck' | translate }}</a
        >
        <table class="table">
          <thead>
            <tr class="graybg">
              <th>{{ 'label.heading.entity' | translate }}</th>
              <th>{{ 'label.heading.product' | translate }}</th>
              <th>{{ 'label.heading.datatable' | translate }}</th>
              <th>{{ 'label.heading.status' | translate }}</th>
              <th>{{ 'label.heading.systemdefined' | translate }}</th>
              <th>{{ 'label.heading.actions' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (c of rows(); track c.id) {
              <tr>
                <td>{{ c.entity | translate }}</td>
                <td>{{ c.productName }}</td>
                <td>{{ c.datatableName }}</td>
                <td>{{ c.status?.value }}</td>
                <td>{{ c.systemDefined }}</td>
                <td>
                  <a class="btn btn-sm btn-danger" (click)="deleteDataTableCheck(c.id)" [mifosHasPermission]="'DELETE_ENTITY_DATATABLE_CHECK'"
                    ><i class="fa fa-trash-o "></i
                  ></a>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="15" (pageChange)="getResultsPage($event)" />
      </div>
    </div>
  `,
})
export class EntityDatatableChecksComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly criteria = useSearchCriteria(() => this.host.nativeElement, 'criterias');
  readonly checks = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly filterText = signal('');
  readonly rows = computed(() => this.checks().filter((c) => objectMatches(c, this.filterText())));

  ngOnInit(): void {
    this.load(0);
    this.filterText.set(this.criteria.read());
  }

  private load(offset: number): void {
    this.http.get<any>(BASE, { params: new HttpParams().set('limit', 15).set('offset', offset) }).subscribe((d) => {
      this.checks.set(d.pageItems ?? []);
      this.total.set(d.totalFilteredRecords ?? 0);
    });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    this.load((pageNumber - 1) * 15);
  }

  onFilter(): void {
    this.criteria.save(this.filterText());
  }

  createDatatableCheck(): void {
    openLegacyModal(this.modals, CreateDatatableCheckComponent, this.injector).result.then(
      () => this.bridge.reloadRoute(),
      () => undefined,
    );
  }

  deleteDataTableCheck(id: number): void {
    const ref = openLegacyModal(this.modals, DeleteDatatableCheckComponent, this.injector);
    ref.componentInstance.checkId = id;
    ref.result.then(
      () => this.bridge.reloadRoute(),
      () => undefined,
    );
  }
}
