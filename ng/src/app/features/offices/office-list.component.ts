import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NavigationService } from '../../core/navigation.service';
import { SearchCriteriaService } from '../../core/search-criteria.service';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe } from '../../shared/pipes';
import { Office, OfficesApi } from './offices.api';
import { OfficeTreeComponent, OfficeNode, buildOfficeTree } from './office-tree.component';
import { LEGACY_SELECT } from '../../shared/legacy-select';

/** AngularJS `filter:text` semantics: case-insensitive substring match on any primitive value, nested values too. */
export function matchesFilter(value: unknown, text: string): boolean {
  const needle = (text || '').toLowerCase();
  if (!needle) {
    return true;
  }
  const visit = (v: unknown): boolean => {
    if (v === null || v === undefined) {
      return false;
    }
    if (typeof v === 'object') {
      return Object.entries(v as Record<string, unknown>).some(([k, inner]) => k.charAt(0) !== '$' && visit(inner));
    }
    return String(v).toLowerCase().indexOf(needle) > -1;
  };
  return visit(value);
}

/** AngularJS `orderBy:'name'`: case-insensitive string order, stable for ties. */
export function orderByName(offices: Office[]): Office[] {
  return offices
    .map((office, index) => ({ office, index }))
    .sort((a, b) => {
      const x = (a.office.name || '').toLowerCase();
      const y = (b.office.name || '').toLowerCase();
      return x < y ? -1 : x > y ? 1 : a.index - b.index;
    })
    .map((e) => e.office);
}

export const OFFICES_PER_PAGE = 15;

/**
 * Route `#/offices` (S1-R005). Port of views/organization/offices.html + OfficesController.js: list view with
 * filter (kept in the `searchCriteria.offices` storage key), name sort and 15-row pagination; tree view; Create and
 * Import buttons for users with CREATE_OFFICE.
 */
@Component({
  selector: 'mifos-office-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe, HasPermissionDirective, PaginationComponent, DateFormatPipe, OfficeTreeComponent, ...LEGACY_SELECT],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.manageoffices' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <div class="float-end">
              @if (isTreeView()) {
                <a (click)="showTree(false, $event)" class="btn btn-primary" href=""
                  ><i class="fa fa-list "></i>&nbsp;&nbsp;{{ 'label.button.listview' | translate }}</a
                >
              } @else {
                <a (click)="showTree(true, $event)" class="btn btn-primary" href=""
                  ><i class="fa fa-sitemap "></i>&nbsp;&nbsp;{{ 'label.button.treeview' | translate }}</a
                >
              }
              <a href="#/createoffice" class="btn btn-primary" [mifosHasPermission]="'CREATE_OFFICE'"
                ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.createoffice' | translate }}</a
              >&nbsp;&nbsp;
              <a href="#/bulkimportoffices" class="btn btn-primary float-end" [mifosHasPermission]="'CREATE_OFFICE'"
                ><i class="fa fa-upload"></i>&nbsp;{{ 'label.button.importoffices' | translate }}</a
              >
            </div>
          </div>
          <br />
          <div class="clear"></div>
          <div [class.ng-hide]="isTreeView()">
            <input
              #filterInput
              ng-model="filterText"
              [ngModel]="filterText()"
              (ngModelChange)="filterText.set($event)"
              (keyup)="onFilter()"
              type="text"
              class="form-control span marginbottom0px"
              [attr.placeholder]="'label.input.filterbynameexternalid' | translate"
              [attr.aria-label]="'label.input.filterbynameexternalid' | translate"
            />
            <table class="table">
              <thead>
                <tr class="graybg">
                  <th>{{ 'label.heading.officeName' | translate }}</th>
                  <th>{{ 'label.heading.externalid' | translate }}</th>
                  <th>{{ 'label.heading.parentoffice' | translate }}</th>
                  <th>{{ 'label.heading.openedon' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (office of pageRows(); track office.id) {
                  <tr class="pointer-main">
                    <td class="pointer" (click)="routeTo(office.id)">{{ office.name }}</td>
                    <td class="pointer" (click)="routeTo(office.id)">{{ office.externalId }}</td>
                    <td class="pointer" (click)="routeTo(office.id)">{{ office.parentName }}</td>
                    <td class="pointer" (click)="routeTo(office.id)">{{ office.openingDate | dateFormat }}</td>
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
          <div [class.ng-hide]="!isTreeView()">
            <mifos-office-tree [nodes]="tree()" [root]="true" />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OfficeListComponent implements OnInit {
  private readonly api = inject(OfficesApi);
  private readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly perPage = OFFICES_PER_PAGE;
  readonly offices = signal<Office[]>([]);
  readonly tree = signal<OfficeNode[]>([]);
  readonly isTreeView = signal(false);
  readonly filterText = signal('');
  readonly page = signal(1);

  readonly filtered = computed(() => orderByName(this.offices()).filter((o) => matchesFilter(o, this.filterText().trim())));
  readonly pageRows = computed(() => {
    const start = (this.page() - 1) * this.perPage;
    return this.filtered().slice(start, start + this.perPage);
  });

  ngOnInit(): void {
    this.filterText.set(this.criteria.read('offices'));
    this.api.getAll().subscribe((data) => {
      this.offices.set(data.map((o) => ({ ...o })));
      this.tree.set(buildOfficeTree(data));
    });
    // ng-autofocus="true"
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  showTree(tree: boolean, event: Event): void {
    event.preventDefault();
    this.isTreeView.set(tree);
  }

  routeTo(id: number): void {
    this.nav.go('/viewoffice/' + id);
  }

  onFilter(): void {
    this.page.set(1);
    this.saveCriteria(this.filterText());
  }

  /** `scope.searchCriteria.offices = …; scope.saveSC()`. */
  private saveCriteria(value: string | null): void {
    this.criteria.write('offices', value);
  }
}
