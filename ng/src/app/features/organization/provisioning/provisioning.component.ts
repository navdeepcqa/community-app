import { ChangeDetectionStrategy, Component, Injector, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { objectMatches } from '../cashmgmt/tellers.component';
import { openConfirm } from '../confirm-modal.component';
import { NumberFormatDirective } from '../number-format.directive';
import { useLegacyFormat, useSearchCriteria } from '../org-shared';
import { ProvisioningApi } from './provisioning.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** AngularJS `orderBy:'x'` for one string/number key, case-insensitive, stable. */
export function orderByKey<T>(list: T[], key: string): T[] {
  const val = (o: T): string | number => {
    const v = (o as Record<string, unknown>)[key];
    return typeof v === 'number' ? v : String(v ?? '').toLowerCase();
  };
  return list
    .map((o, i) => ({ o, i }))
    .sort((a, b) => {
      const x = val(a.o);
      const y = val(b.o);
      return x < y ? -1 : x > y ? 1 : a.i - b.i;
    })
    .map((e) => e.o);
}

/** Route `#/viewallprovisionings` (S2-R028). Port of ViewAllProvisioningCriteria.html + its controller. */
@Component({
  selector: 'mifos-provisioning-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, HasPermissionDirective, PaginationComponent, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.provisioningcriteria' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <div class="row">
              <div class="col-md-6">
                <input
                  [ngModel]="filterText()"
                  (ngModelChange)="filterText.set($event)"
                  type="text"
                  class="form-control "
                  (keyup)="onFilter()"
                  [attr.placeholder]="'label.input.filterbyname' | translate"
                  [attr.aria-label]="'label.input.filterbyname' | translate"
                />
              </div>
              <div class="col-md-6">
                <a href="#/createprovisioningcriteria" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_PROVISIONING_CRITERIA'"
                  ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createprovisioningcriteria' | translate }}</a
                >
              </div>
            </div>
          </div>
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.createdby' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (c of pageRows(); track c.criteriaId) {
                <tr class="pointer-main">
                  <td class="pointer" (click)="routeTo(c.criteriaId)">{{ c.criteriaName }}</td>
                  <td class="pointer" (click)="routeTo(c.criteriaId)">{{ c.createdBy }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="filtered().length" [itemsPerPage]="15" (pageChange)="page.set($event)" />
        </div>
      </div>
    </div>
  `,
})
export class ProvisioningListComponent implements OnInit {
  private readonly api = inject(ProvisioningApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly criteria = useSearchCriteria(() => this.host.nativeElement, 'criterias');
  readonly criterias = signal<any[]>([]);
  readonly filterText = signal('');
  readonly page = signal(1);
  readonly filtered = computed(() => orderByKey(this.criterias(), 'criteriaName').filter((c) => objectMatches(c, this.filterText())));
  readonly pageRows = computed(() => this.filtered().slice((this.page() - 1) * 15, this.page() * 15));

  ngOnInit(): void {
    this.filterText.set(this.criteria.read());
    this.api.getAll().subscribe((d) => this.criterias.set(d));
  }

  onFilter(): void {
    this.page.set(1);
    this.criteria.save(this.filterText());
  }

  routeTo(id: number): void {
    this.bridge.navigate('/viewprovisioningcriteria/' + id);
  }
}

/** Route `#/viewprovisioningcriteria/:criteriaId` (S2-R030). Port of ViewProvisioningCriteria.html + its controller. */
@Component({
  selector: 'mifos-provisioning-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/viewallprovisionings">{{ 'label.anchor.provisioningcriteria' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.viewprovisioningcriteria' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form name="createprovisioningcriteriaform" novalidate="" (submit)="$event.preventDefault()">
            <fieldset class="row mx-0">
              <div class="row px-0">
                <div class="col-md-6">
                  <h3><strong>{{ data()?.criteriaName }}</strong></h3>
                </div>
                <div class="col-md-6">
                  <div class="float-end">
                    <a
                      [attr.href]="'#/editprovisioningcriteria/' + (data()?.criteriaId ?? '')"
                      class="btn btn-primary"
                      [mifosHasPermission]="'UPDATE_CRITERIA'"
                      ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                    >
                    <button type="button" (click)="remove()" class="btn btn-danger" [mifosHasPermission]="'DELETE_CRITERIA'">
                      <i class="fa fa-trash-o "></i>&nbsp;&nbsp;{{ 'label.button.delete' | translate }}
                    </button>
                  </div>
                </div>
              </div>
              <hr />
              <label class="col-form-label text-sm-end col-sm-2" for="loanproducts">{{ 'label.input.loanproduct' | translate }}</label>
              <div class="col-sm-8">
                <textarea id="loanproducts" rows="3" name="loanproducts" class="form-control" disabled [value]="productNames()"></textarea>
              </div>
              <table class="table px-0" [class.ng-hide]="!(defs().length > 0)">
                <tbody>
<tr class="graybg">
                  <th>{{ 'label.heading.provisioningcategory' | translate }}</th>
                  <th>{{ 'label.heading.minimumage' | translate }}</th>
                  <th>{{ 'label.heading.maximumage' | translate }}</th>
                  <th>{{ 'label.heading.provisioningpercentage' | translate }}</th>
                  <th>{{ 'label.heading.provisioningliabilityaccount' | translate }}</th>
                  <th>{{ 'label.heading.provisioningexpenseaccount' | translate }}</th>
                </tr>
                @for (c of defs(); track $index) {
                  <tr>
                    <td>{{ c.categoryName }}</td>
                    <td>{{ c.minAge }}</td>
                    <td>{{ c.maxAge }}</td>
                    <td>{{ c.provisioningPercentage }}</td>
                    <td>{{ c.liabilityName }}</td>
                    <td>{{ c.expenseName }}</td>
                  </tr>
                }
</tbody>
              </table>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ProvisioningViewComponent implements OnInit {
  readonly criteriaId = input<string | number | null>(null);
  private readonly api = inject(ProvisioningApi);
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly bridge = inject(LegacyBridgeService);
  readonly data = signal<any>(null);
  readonly defs = computed(() => orderByKey<any>(this.data()?.definitions ?? [], 'categoryId'));
  readonly productNames = computed(() => (this.data()?.loanProducts ?? []).map((p: any) => p.name).join(', '));

  ngOnInit(): void {
    this.api.get(this.criteriaId()!).subscribe((d) => this.data.set(d));
  }

  remove(): void {
    openConfirm(this.modals, 'label.heading.delete', () => this.api.delete(this.data()?.criteriaId), true, this.injector).then(
      () => this.bridge.navigate('/viewallprovisionings/'),
      () => undefined,
    );
  }
}

/**
 * Routes `#/createprovisioningcriteria` (S2-R029) and `#/editprovisioningcriteria/:criteriaId` (S2-R031). Port of
 * Create/EditProvisioningCriteria.html and their controllers: product pick lists, one row per provisioning category
 * (number-format ages and percentage, liability and expense GL accounts), required checks shown after Save.
 */
@Component({
  selector: 'mifos-provisioning-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, ApiValidateComponent, FormValidateComponent, HasPermissionDirective, NumberFormatDirective, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/viewallprovisionings">{{ 'label.anchor.provisioningcriteria' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.createprovisioningcriteria' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <form #f="ngForm" novalidate="" (ngSubmit)="submit(f)">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" [attr.for]="isEdit() ? 'criteriaName' : 'name'"
                  >{{ 'label.input.provisioningcriteria' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input [attr.name]="isEdit() ? 'criteriaName' : 'name'" [name]="isEdit() ? 'criteriaName' : 'name'" type="text" [id]="isEdit() ? 'criteriaName' : 'name'" [(ngModel)]="criteriaName" #nameCtl="ngModel" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  <mifos-form-validate [control]="nameCtl.control" [submitted]="attempted()" />
                </div>
              </div>
              <div class="row mb-3">
                <div class="col-sm-3 col-md-3 offset-md-1 row mx-0">
                  <label class="col-form-label text-sm-end col-sm-9" for="available">{{ 'label.input.allproducts' | translate }}</label>
                  <select ng-model="available" id="available" name="available" class="form-select multiselectmin col-auto px-0" multiple [(ngModel)]="available">
                    @for (p of allProducts(); track p.id) {
                      <option [value]="'' + p.id">
                        {{ p.name }}
                      </option>
                    }
                  </select>
                </div>
                <div class="col-sm-1 col-md-1 paddedtop25px">
                  <button type="button" class="btn btn-primary" (click)="addLoanProduct()" aria-label="Add"><i class="fa fa-angle-double-right"></i></button>
                  <br />
                  <button type="button" class="btn btn-primary" (click)="removeLoanProduct()" aria-label="Remove"><i class="fa fa-angle-double-left"></i></button>
                </div>
                <div class="col-sm-3 col-md-3 row mx-0">
                  <label class="col-form-label text-sm-end col-sm-9" for="selected">{{ 'label.input.selectedproducts' | translate }}</label>
                  <select ng-model="selected" id="selected" name="selected" class="form-select multiselectmin col-auto px-0" multiple [(ngModel)]="selected">
                    @for (p of selectedProducts(); track p.id) {
                      <option [value]="'' + p.id">
                        {{ p.name }}
                      </option>
                    }
                  </select>
                </div>
              </div>
              <table class="table" [class.ng-hide]="!(definitions().length > 0)">
                <tbody>
<tr class="graybg">
                  <th>{{ 'label.heading.provisioningcategory' | translate }}</th>
                  <th>{{ 'label.heading.minimumage' | translate }}</th>
                  <th>{{ 'label.heading.maximumage' | translate }}</th>
                  <th>{{ 'label.heading.provisioningpercentage' | translate }}</th>
                  <th>{{ 'label.heading.provisioningliabilityaccount' | translate }}</th>
                  <th>{{ 'label.heading.provisioningexpenseaccount' | translate }}</th>
                </tr>
                @for (c of shownDefinitions(); track $index; let i = $index) {
                  <tr>
                    <td>{{ c.categoryName }}</td>
                    <td>
                      <input ng-model="provisioningcategory.minAge" id="minAge" [attr.name]="'minAge'" [name]="'minAge' + i" class="form-control" type="text" [(ngModel)]="c.minAge" #minCtl="ngModel" [attr.placeholder]="'label.input.indays' | translate" [attr.aria-label]="'label.heading.minimumage' | translate" mifosNumberFormat required (focus)="doFocus(i)" />
                      <span class="error" [class.ng-hide]="!(attempted() && minCtl.errors?.['required'])">{{ 'label.requirefield' | translate }}</span>
                    </td>
                    <td>
                      <input ng-model="provisioningcategory.maxAge" id="maxAge" [attr.name]="'maxAge'" [name]="'maxAge' + i" class="form-control" type="text" [(ngModel)]="c.maxAge" #maxCtl="ngModel" [attr.placeholder]="'label.input.indays' | translate" [attr.aria-label]="'label.heading.maximumage' | translate" mifosNumberFormat required />
                      <span class="error" [class.ng-hide]="!(attempted() && maxCtl.errors?.['required'])">{{ 'label.requirefield' | translate }}</span>
                    </td>
                    <td>
                      <input ng-model="provisioningcategory.provisioningPercentage" id="percentage" [attr.name]="'percentage'" [name]="'percentage' + i" class="form-control" type="text" [(ngModel)]="c.provisioningPercentage" #pctCtl="ngModel" [attr.placeholder]="'label.input.amount' | translate" [attr.aria-label]="'label.heading.provisioningpercentage' | translate" mifosNumberFormat required />
                      <span class="error" [class.ng-hide]="!(attempted() && pctCtl.errors?.['required'])">{{ 'label.requirefield' | translate }}</span>
                    </td>
                    <td>
                      <select ng-model="provisioningcategory.liabilityAccount" id="liabilitaccont" [attr.name]="'liabilitaccont'" [name]="'liabilitaccont' + i" [(ngModel)]="c.liabilityAccount" #liaCtl="ngModel" class="form-select" required [attr.aria-label]="'label.heading.provisioningliabilityaccount' | translate">
                        <option [ngValue]="undefined">{{ 'label.selectliabilitiaccount' | translate }}</option>
                        @for (a of liability(); track a.id) {
                          <option [ngValue]="a.id">{{ a.name }}</option>
                        }
                      </select>
                      <span class="error" [class.ng-hide]="!(attempted() && liaCtl.errors?.['required'])">{{ 'label.requirefield' | translate }}</span>
                    </td>
                    <td>
                      <select ng-model="provisioningcategory.expenseAccount" id="expenseaccount" [attr.name]="'expenseaccount'" [name]="'expenseaccount' + i" [(ngModel)]="c.expenseAccount" #expCtl="ngModel" class="form-select" required [attr.aria-label]="'label.heading.provisioningexpenseaccount' | translate">
                        <option [ngValue]="undefined">{{ 'label.selectexpenseaccount' | translate }}</option>
                        @for (a of expense(); track a.id) {
                          <option [ngValue]="a.id">{{ a.name }}</option>
                        }
                      </select>
                      <span class="error" [class.ng-hide]="!(attempted() && expCtl.errors?.['required'])">{{ 'label.requirefield' | translate }}</span>
                    </td>
                  </tr>
                }
</tbody>
              </table>
              <div class="offset-md-3">
                <a id="cancel" href="#/viewallprovisionings">
                  <button type="reset" class="btn btn-outline-secondary">{{ 'label.button.cancel' | translate }}</button>
                </a>
                <button id="save" type="submit" class="btn btn-primary" [mifosHasPermission]="'CREATE_PROVISIONINGCRITERIA'">
                  {{ 'label.button.save' | translate }}
                </button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class ProvisioningEditComponent implements OnInit {
  readonly criteriaId = input<string | number | null>(null);
  private readonly api = inject(ProvisioningApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();
  readonly isEdit = computed(() => this.criteriaId() !== null && this.criteriaId() !== undefined && this.criteriaId() !== '');
  readonly attempted = signal(false);
  readonly allProducts = signal<any[]>([]);
  readonly selectedProducts = signal<any[]>([]);
  readonly definitions = signal<any[]>([]);
  readonly glAccounts = signal<any[]>([]);
  criteriaName: string | undefined;
  private loadedCriteriaId: number | undefined;
  available: string[] = [];
  selected: string[] = [];

  /** Edit sorts the rows by category (`orderBy:'categoryId'`); create keeps the template order. */
  readonly shownDefinitions = computed(() => (this.isEdit() ? orderByKey(this.definitions(), 'categoryId') : this.definitions()));
  /** Create filters the GL accounts by type (`filter: {type: {code: …}}`); edit lists every account in both. */
  readonly liability = computed(() =>
    this.isEdit() ? this.glAccounts() : this.glAccounts().filter((a) => String(a?.type?.code ?? '').toLowerCase().includes('accounttype.liability')),
  );
  readonly expense = computed(() =>
    this.isEdit() ? this.glAccounts() : this.glAccounts().filter((a) => String(a?.type?.code ?? '').toLowerCase().includes('accounttype.expense')),
  );

  ngOnInit(): void {
    if (this.isEdit()) {
      this.api.get(this.criteriaId()!, true).subscribe((d) => {
        this.selectedProducts.set(d.selectedLoanProducts ?? []);
        this.allProducts.set(d.loanProducts ?? []);
        this.definitions.set(d.definitions ?? []);
        this.criteriaName = d.criteriaName;
        this.loadedCriteriaId = d.criteriaId;
        this.glAccounts.set(d.glAccounts ?? []);
      });
    } else {
      this.api.template().subscribe((d) => {
        this.allProducts.set(d.loanProducts ?? []);
        this.definitions.set(d.definitions ?? []);
        this.glAccounts.set(d.glAccounts ?? []);
      });
    }
  }

  addLoanProduct(): void {
    const all = [...this.allProducts()];
    const sel = [...this.selectedProducts()];
    for (const id of this.available) {
      // eslint-disable-next-line eqeqeq
      const j = all.findIndex((p) => p.id == id);
      if (j > -1) {
        sel.push({ id, name: all[j].name, includeInBorrowerCycle: all[j].includeInBorrowerCycle });
        all.splice(j, 1);
      }
    }
    this.allProducts.set(all);
    this.selectedProducts.set(sel);
  }

  removeLoanProduct(): void {
    const all = [...this.allProducts()];
    const sel = [...this.selectedProducts()];
    for (const id of this.selected) {
      // eslint-disable-next-line eqeqeq
      const j = sel.findIndex((p) => p.id == id);
      if (j > -1) {
        all.push({ id, name: sel[j].name, includeInBorrowerCycle: sel[j].includeInBorrowerCycle });
        sel.splice(j, 1);
      }
    }
    this.allProducts.set(all);
    this.selectedProducts.set(sel);
  }

  doFocus(index: number): void {
    const defs = this.definitions();
    if (index > 0 && !defs[index].minAge) {
      defs[index].minAge = parseInt(defs[index - 1].maxAge, 10) + 1;
    }
  }

  submit(f: NgForm): void {
    this.attempted.set(true);
    if (f.invalid) {
      return;
    }
    const body: Record<string, unknown> = { criteriaName: this.criteriaName, locale: this.fmt.locale() };
    if (this.isEdit()) {
      body['criteriaId'] = this.loadedCriteriaId;
    }
    body['loanProducts'] = this.selectedProducts();
    body['definitions'] = this.definitions();
    const call = this.isEdit() ? this.api.update(this.criteriaId()!, body) : this.api.create(body);
    call.subscribe({ next: (d) => this.bridge.navigate('/viewprovisioningcriteria/' + d.resourceId), error: () => undefined });
  }
}
