import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { PaginationComponent } from '../../../shared/pagination.component';
import { StatusLookupPipe, fieldContains, useSearchCriteria } from '../org-shared';
import { Employee, EmployeesApi } from './employees.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/**
 * Route `#/employees` (S2-R002). Port of views/organization/employees.html + EmployeeController.js: name filter kept
 * in `searchCriteria.employees`, Active/Inactive radio filter, 15-row pagination, status icon with tooltip, Create and
 * Import buttons for CREATE_STAFF.
 */
@Component({
  selector: 'mifos-employee-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, FormsModule, TranslatePipe, NgbTooltip, HasPermissionDirective, PaginationComponent, StatusLookupPipe, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.manageemployees' | translate }}&nbsp;&nbsp;</li>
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
                  (keyup)="onFilter()"
                  class="form-control"
                  [attr.placeholder]="'label.input.filterbyname' | translate"
                  [attr.aria-label]="'label.input.filterbyname' | translate"
                />
              </div>
              <div class="col-md-6">
                <div class="float-end">
                  <a href="#/createemployee" class="btn btn-primary" [mifosHasPermission]="'CREATE_STAFF'"
                    ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createemployee' | translate }}</a
                  >
                  <a href="#/bulkimportemployees" class="btn btn-primary" [mifosHasPermission]="'CREATE_STAFF'">
                    <i class="fa fa-upload"></i>&nbsp;{{ 'label.button.importemployees' | translate }}</a
                  >
                </div>
              </div>
            </div>
            <br />
            <div class="row">
              <div class="float-end row mx-0 px-0 ms-auto">
                <div class="col-md-12">
                  <form>
                    <input
                      type="radio"
                      id="radio_active"
                      name="showActive"
                      [checked]="showActive()"
                      (change)="setActive(true)"
                      style="margin:5px"
                    />
                    <label for="radio_active" style="margin-right:25px"> Active </label>
                    <input
                      type="radio"
                      id="radio_inactive"
                      name="showActive"
                      [checked]="!showActive()"
                      (change)="setActive(false)"
                      style="margin:5px"
                    />
                    <label for="radio_inactive" style="margin-right:75px"> Inactive </label>
                  </form>
                </div>
              </div>
            </div>
          </div>
          <br />
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.isLoanOfficer' | translate }}</th>
                <th>{{ 'label.heading.office' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (employee of pageRows(); track employee.id) {
                <tr class="pointer-main">
                  <td class="pointer" (click)="routeTo(employee.id)">{{ employee.displayName }}</td>
                  <td class="pointer" (click)="routeTo(employee.id)">{{ employee.isLoanOfficer }}</td>
                  <td class="pointer" (click)="routeTo(employee.id)">{{ employee.officeName }}</td>
                  <td class="pointer" (click)="routeTo(employee.id)">
                    <i
                      class="fa fa-stop {{ 'employees.StatusType.active.' + employee.isActive | statusLookup }}"
                      [ngbTooltip]="'label.tooltip.employees.active.' + employee.isActive | translate"
                      placement="right"
                    ></i>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination
            [page]="page()"
            [totalItems]="filtered().length"
            [itemsPerPage]="perPage"
            (pageChange)="page.set($event)"
          />
        </div>
      </div>
    </div>
  `,
})
export class EmployeeListComponent implements OnInit {
  private readonly api = inject(EmployeesApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly criteria = useSearchCriteria(() => this.host.nativeElement, 'employees');

  readonly perPage = 15;
  readonly employees = signal<Employee[]>([]);
  readonly filterText = signal('');
  readonly showActive = signal(true);
  readonly page = signal(1);

  readonly filtered = computed(() =>
    this.employees().filter(
      (e) => fieldContains(e.displayName, this.filterText()) && String(e.isActive) === String(this.showActive()),
    ),
  );
  readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.perPage;
    return this.filtered().slice(start, start + this.perPage);
  });

  ngOnInit(): void {
    this.filterText.set(this.criteria.read());
    this.api.getAll().subscribe((data) => this.employees.set(data));
    // ng-autofocus="true"
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  setActive(value: boolean): void {
    this.showActive.set(value);
    this.page.set(1);
  }

  onFilter(): void {
    this.page.set(1);
    this.criteria.save(this.filterText());
  }

  routeTo(id: number): void {
    this.bridge.navigate('/viewemployee/' + id);
  }
}
