import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PaginationComponent } from '../../shared/pagination.component';
import { StatusLookupPipe } from '../organization/org-shared';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngFilter, ngOrderBy } from './s5-shared';
import { NavigationService } from '../../core/navigation.service';
import { injectFilterMemory } from '../../core/search-criteria.service';

/* eslint-disable @typescript-eslint/no-explicit-any */

const PER_PAGE = 15;

/** What differs between the client, group and center lists. */
interface ListConfig {
  /** `orderBy` key of the rows. */
  orderKey: string;
  /** Route prefix of a row's view screen. */
  viewPath: string;
  /** Status code of the rows hidden until "Show all" is ticked. */
  closedCode: string;
  /** One server page at `offset`. */
  loadPage: (offset: number) => Observable<ListPage>;
  /** The `resource` of `/search`. */
  searchResource: string;
  /** A search result as a row, or null to leave it out. */
  mapSearchResult: (result: SearchResult) => ListRow | null;
  /** Filter-text memory (`searchCriteria[key]`), or null when the list keeps none. */
  memory: { read: () => string; write: (text: string) => void } | null;
}

/** A row of the client/group/center lists (Fineract list items; their shape differs per entity). */
type ListRow = any;

interface ListPage {
  totalFilteredRecords: number;
  pageItems?: ListRow[];
}

/** One `/search` hit. */
interface SearchResult {
  entityId: number;
  entityType: string;
  entityName?: string;
  entityAccountNo?: string;
  entityExternalId?: string;
  entityStatus?: { value?: string; code?: string };
  parentId?: number;
  parentName?: string;
  parentExternalId?: string;
}

/**
 * Shared behaviour of ClientController / GroupController / CenterController: server-side pages of 15 (dir-paginate
 * with total-items), `orderBy` + `filter:filterText` on the current page, the global search that replaces the list
 * with client-side pages of the search results, and the "Show all" checkbox that reveals closed rows (ng-show).
 * Each list screen owns one instance (`list`); create it in an injection context.
 */
export class EntityListState {
  private readonly api = inject(S5Api);
  private readonly nav = inject(NavigationService);

  readonly perPage = PER_PAGE;
  readonly rows = signal<ListRow[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly filterText = signal('');
  searchText = '';
  readonly showClosed = signal(false);
  private actual: ListRow[] = [];

  readonly visibleRows = computed(() => ngFilter(ngOrderBy(this.rows(), this.config.orderKey), this.filterText()));

  constructor(private readonly config: ListConfig) {}

  /** First page, filter text from the search memory, focus on the filter input (`ng-autofocus`). */
  start(host: HTMLElement): void {
    if (this.config.memory) {
      this.filterText.set(this.config.memory.read());
    }
    this.initPage();
    setTimeout(() => host.querySelector<HTMLInputElement>('input')?.focus());
  }

  /** keyup on the filter input. ClientController has no `onFilter` (nothing is remembered). */
  onFilter(): void {
    this.config.memory?.write(this.filterText());
  }

  isHidden(row: ListRow): boolean {
    return !(row?.status?.code !== this.config.closedCode || this.showClosed());
  }

  routeTo(id: number): void {
    this.nav.go(this.config.viewPath + id);
  }

  initPage(): void {
    this.page.set(1);
    this.config.loadPage(0).subscribe((data) => {
      this.total.set(data.totalFilteredRecords);
      this.rows.set(data.pageItems ?? []);
    });
  }

  getResultsPage(pageNumber: number): void {
    this.page.set(pageNumber);
    if (this.searchText) {
      const start = (pageNumber - 1) * PER_PAGE;
      this.rows.set(this.actual.slice(start, start + PER_PAGE));
      return;
    }
    this.config.loadPage((pageNumber - 1) * PER_PAGE).subscribe((data) => this.rows.set(data.pageItems ?? []));
  }

  search(event?: Event): void {
    event?.preventDefault();
    this.actual = [];
    this.filterText.set('');
    const searchString = this.searchText.replace(/(^"|"$)/g, '');
    const exactMatch = searchString.localeCompare(this.searchText) !== 0;
    if (!this.searchText) {
      this.initPage();
      return;
    }
    this.api
      .get<SearchResult[]>(['search'], { query: searchString, resource: this.config.searchResource, exactMatch })
      .pipe(quiet())
      .subscribe((data) => {
        for (const result of data ?? []) {
          const row = this.config.mapSearchResult(result);
          if (row) {
            this.actual.push(row);
          }
        }
        this.total.set(this.actual.length);
        this.page.set(1);
        this.rows.set(this.actual.slice(0, PER_PAGE));
      });
  }
}

/** Groups and centers: paged by name, filter text remembered, search on the "groups" resource. */
function groupingConfig(resource: 'groups' | 'centers', entityType: string, viewPath: string, closedCode: string): ListConfig {
  const api = inject(S5Api);
  return {
    orderKey: 'name',
    viewPath,
    closedCode,
    loadPage: (offset) => api.get<ListPage>([resource], { offset, limit: PER_PAGE, paged: 'true', orderBy: 'name', sortOrder: 'ASC' }),
    // Both controllers search the "groups" resource (centers are groups in Fineract).
    searchResource: 'groups',
    mapSearchResult: (result) =>
      result.entityType !== entityType
        ? null
        : {
            name: result.entityName,
            id: result.entityId,
            accountNo: result.entityAccountNo,
            officeName: result.parentName,
            status: { value: result.entityStatus?.value, code: result.entityStatus?.code },
            subStatus: {},
            externalId: result.entityExternalId,
          },
    memory: injectFilterMemory(resource),
  };
}

const IMPORTS = [FormsModule, TranslatePipe, NgbTooltip, HasPermissionDirective, PaginationComponent, StatusLookupPipe];

/** Route `#/clients` (S5-R001). Port of views/clients/clients.html + ClientController.js. */
@Component({
  selector: 'mifos-client-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: [...IMPORTS, ApiValidateComponent],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="active">{{ 'label.anchor.clients' | translate }}</li>
      </ul>
      <mifos-api-validate />

      <div class="card">
        <div class="toolbar">
          <h4 class="pull-left">List of Clients</h4>
        </div>
        <div class="content">
          <br />
          <div class="row">
            <div class="col-sm-8">
              
  <form (submit)="list.search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="list.filterText()" (ngModelChange)="list.filterText.set($event)" [name]="'filterText'" (keyup)="list.onFilter()" type="text"
          class="form-control unstyled" [attr.placeholder]="'label.input.filterbynameaccno' | translate" />
      </div>
      <div class="col-md-8">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="list.searchText" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameAccNo' | translate"
            class="form-control unstyled" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="list.showClosed()" (ngModelChange)="list.showClosed.set($event)" />
              &nbsp;{{ 'label.button.showall' | translate }}
            </label>
          </div>
        </div>
      </div>
    </div>
  </form>
            </div>
            <div class="col-sm-4">
              <a href="#/createclient" class="btn btn-primary pull-right" [mifosHasPermission]="'CREATE_CLIENT'"
                ><i class="fa fa-plus"></i> {{ 'label.button.createclient' | translate }}</a
              >
              &nbsp;&nbsp;
              <a href="#/bulkimportclients" style="margin-right: 5px" class="btn btn-primary pull-right" [mifosHasPermission]="'CREATE_CLIENT'"
                ><i class="fa fa-upload"></i>&nbsp;{{ 'label.button.importclients' | translate }}</a
              >
            </div>
          </div>
          <hr />
          <table class="table">
            <thead>
              <tr>
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.clientno' | translate }}</th>
                <th>{{ 'label.heading.externalid' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
                <th>{{ 'label.heading.office' | translate }}</th>
                <th>{{ 'label.heading.staff' | translate }}</th>
              </tr>
            </thead>

            <tbody>
              @for (client of list.visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="list.isHidden(client)">
                  <td class="pointer" (click)="list.routeTo(client.id)">{{ client.displayName }}</td>
                  <td class="pointer" (click)="list.routeTo(client.id)">{{ client.accountNo }}</td>
                  <td class="pointer" (click)="list.routeTo(client.id)">{{ client.externalId }}</td>
                  <td class="pointer" (click)="list.routeTo(client.id)">
                    <i class="fa fa-stop {{ client.status?.code | statusLookup }}" [ngbTooltip]="client.status?.value" placement="top"></i>
                    @if (client.subStatus?.description) {
                      <small>[{{ client.subStatus.description }}]</small>
                    }
                  </td>
                  <td class="pointer" (click)="list.routeTo(client.id)">{{ client.officeName }}</td>
                  <td class="pointer" (click)="list.routeTo(client.id)">{{ client.staffName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="list.page()" [totalItems]="list.total()" [itemsPerPage]="list.perPage" (pageChange)="list.getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class ClientListComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly api = inject(S5Api);
  readonly list = new EntityListState({
    orderKey: 'displayName',
    viewPath: '/viewclient/',
    closedCode: 'clientStatusType.closed',
    // clientResource.getAllClients: default params limit=1000 & status are overridden by offset/limit.
    loadPage: (offset) => this.api.get<ListPage>(['clients'], { offset, limit: PER_PAGE }),
    searchResource: 'clients,clientIdentifiers',
    mapSearchResult: (result) => {
      const client: ListRow = { status: { value: result.entityStatus?.value, code: result.entityStatus?.code }, subStatus: {} };
      if (result.entityType === 'CLIENT') {
        client.displayName = result.entityName;
        client.accountNo = result.entityAccountNo;
        client.id = result.entityId;
        client.externalId = result.entityExternalId;
        client.officeName = result.parentName;
      } else if (result.entityType === 'CLIENTIDENTIFIER') {
        client.displayName = result.parentName;
        client.id = result.parentId;
        client.externalId = result.parentExternalId;
      }
      return client;
    },
    // ClientController has no `onFilter` (the template's ng-keyup calls an undefined function).
    memory: null,
  });

  ngOnInit(): void {
    this.list.start(this.host.nativeElement);
  }
}

/** Route `#/groups` (S5-R022). Port of views/groups/groups.html + GroupController.js. */
@Component({
  selector: 'mifos-group-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: IMPORTS,
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="active">{{ 'label.anchor.groups' | translate }}</li>
      </ul>
      <div class="card">
        <div class="toolbar">
          <h4>List of Groups</h4>
        </div>
        <div class="content">
          <br />
          <div class="row">
            <div class="col-sm-10">
              
  <form (submit)="list.search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="list.filterText()" (ngModelChange)="list.filterText.set($event)" [name]="'filterText'" (keyup)="list.onFilter()" type="text"
          class="span form-control" [attr.placeholder]="'label.input.filterbynameorstatusoroffice' | translate" />
      </div>
      <div class="col-md-6">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="list.searchText" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameExternalId' | translate"
            class="form-control" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="list.showClosed()" (ngModelChange)="list.showClosed.set($event)" />
              &nbsp;{{ 'label.button.showall' | translate }}
            </label>
          </div>
        </div>
      </div>
    </div>
  </form>
            </div>
            <div class="col-sm-2">
              <a href="#/creategroup" class="btn btn-primary pull-right" [mifosHasPermission]="'CREATE_GROUP'"
                ><i class="fa fa-plus "></i>{{ 'label.button.creategroup' | translate }}</a
              >
            </div>
          </div>
          <hr />
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.accnum' | translate }}</th>
                <th>{{ 'label.heading.externalid' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
                <th>{{ 'label.heading.office' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (group of list.visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="list.isHidden(group)">
                  <td class="pointer" (click)="list.routeTo(group.id)">{{ group.name }}</td>
                  <td class="pointer" (click)="list.routeTo(group.id)">{{ group.accountNo }}</td>
                  <td class="pointer" (click)="list.routeTo(group.id)">{{ group.externalId }}</td>
                  <td class="pointer" (click)="list.routeTo(group.id)">
                    <i class="fa fa-stop {{ group.status?.code | statusLookup }}" [ngbTooltip]="group.status?.value" placement="top"> </i>
                  </td>
                  <td (click)="list.routeTo(group.id)">{{ group.officeName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="list.page()" [totalItems]="list.total()" [itemsPerPage]="list.perPage" (pageChange)="list.getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class GroupListComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  // GroupController hides rows whose status is the *client* closed code (as in the original template).
  readonly list = new EntityListState(groupingConfig('groups', 'GROUP', '/viewgroup/', 'clientStatusType.closed'));

  ngOnInit(): void {
    this.list.start(this.host.nativeElement);
  }
}

/** Route `#/centers` (S5-R037). Port of views/centers/centers.html + CenterController.js. */
@Component({
  selector: 'mifos-center-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  preserveWhitespaces: true,
  imports: IMPORTS,
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="active">{{ 'label.anchor.centers' | translate }}</li>
      </ul>
      <div class="card">
        <div class="toolbar">
          <h4>List of Centers</h4>
        </div>
        <div class="content">
          <br />
          <div class="row">
            <div class="col-sm-8">
              
  <form (submit)="list.search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="list.filterText()" (ngModelChange)="list.filterText.set($event)" [name]="'filterText'" (keyup)="list.onFilter()" type="text"
          class="span form-control" [attr.placeholder]="'label.input.filterbynameorstatusoroffice' | translate" />
      </div>
      <div class="col-md-8">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="list.searchText" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameExternalId' | translate"
            class="form-control" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="list.showClosed()" (ngModelChange)="list.showClosed.set($event)" />
              &nbsp;{{ 'label.button.showall' | translate }}
            </label>
          </div>
        </div>
      </div>
    </div>
  </form>
            </div>
            <div class="col-sm-4">
              <a href="#/createcenter" class="btn btn-primary pull-right" [mifosHasPermission]="'CREATE_CENTER'"
                ><i class="fa fa-plus "></i>{{ 'label.button.createcenter' | translate }}</a
              >
              <a href="#/bulkimportcenters" class="btn btn-primary pull-right" [mifosHasPermission]="'CREATE_CENTER'"
                ><i class="fa fa-upload"></i>&nbsp;{{ 'label.button.importcenters' | translate }}</a
              >
            </div>
          </div>
          <hr />
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.accnum' | translate }}</th>
                <th>{{ 'label.heading.externalid' | translate }}</th>
                <th>{{ 'label.heading.status' | translate }}</th>
                <th>{{ 'label.heading.office' | translate }}</th>
              </tr>
            </thead>

            <tbody>
              @for (center of list.visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="list.isHidden(center)">
                  <td class="pointer" (click)="list.routeTo(center.id)">{{ center.name }}</td>
                  <td class="pointer" (click)="list.routeTo(center.id)">{{ center.accountNo }}</td>
                  <td class="pointer" (click)="list.routeTo(center.id)">{{ center.externalId }}</td>
                  <td class="pointer" (click)="list.routeTo(center.id)">
                    <i class="fa fa-stop {{ center.status?.code | statusLookup }}" [ngbTooltip]="center.status?.value" placement="top"> </i>
                  </td>
                  <td class="pointer" (click)="list.routeTo(center.id)">{{ center.officeName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="list.page()" [totalItems]="list.total()" [itemsPerPage]="list.perPage" (pageChange)="list.getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class CenterListComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly list = new EntityListState(groupingConfig('centers', 'CENTER', '/viewcenter/', 'groupingStatusType.closed'));

  ngOnInit(): void {
    this.list.start(this.host.nativeElement);
  }
}
