import { ChangeDetectionStrategy, Component, Directive, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { PaginationComponent } from '../../shared/pagination.component';
import { StatusLookupPipe, useSearchCriteria } from '../organization/org-shared';
import { S5Api } from './s5.api';
import { quiet } from './s5-shared';
import { ngFilter, ngOrderBy } from './s5-shared';

/* eslint-disable @typescript-eslint/no-explicit-any */

const PER_PAGE = 15;

/**
 * Shared behaviour of ClientController / GroupController / CenterController: server-side pages of 15 (dir-paginate
 * with total-items), `orderBy` + `filter:filterText` on the current page, the global search that replaces the list
 * with client-side pages of the search results, and the "Show all" checkbox that reveals closed rows (ng-show).
 */
@Directive()
abstract class EntityList implements OnInit {
  protected readonly api = inject(S5Api);
  protected readonly bridge = inject(LegacyBridgeService);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly perPage = PER_PAGE;
  readonly rows = signal<any[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly filterText = signal('');
  searchText = '';
  readonly showClosed = signal(false);
  private actual: any[] = [];

  protected abstract readonly orderKey: string;
  protected abstract readonly viewPath: string;
  protected abstract readonly closedCode: string;
  protected abstract loadPage(offset: number): ReturnType<S5Api['get']>;
  protected abstract searchQuery(text: string, exactMatch: boolean): { resource: string };
  protected abstract mapSearchResult(result: any): any | null;

  readonly visibleRows = computed(() => ngFilter(ngOrderBy(this.rows(), this.orderKey), this.filterText()));

  ngOnInit(): void {
    this.initPage();
    // ng-autofocus="true"
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  isHidden(row: any): boolean {
    return !(row?.status?.code !== this.closedCode || this.showClosed());
  }

  routeTo(id: number): void {
    this.bridge.navigate(this.viewPath + id);
  }

  initPage(): void {
    this.page.set(1);
    this.loadPage(0).subscribe((data: any) => {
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
    this.loadPage((pageNumber - 1) * PER_PAGE).subscribe((data: any) => this.rows.set(data.pageItems ?? []));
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
    const { resource } = this.searchQuery(searchString, exactMatch);
    this.api.get<any[]>(['search'], { query: searchString, resource, exactMatch }).pipe(quiet()).subscribe((data) => {
      for (const result of data ?? []) {
        const row = this.mapSearchResult(result);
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
              
  <form (submit)="search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="filterText()" (ngModelChange)="filterText.set($event)" [attr.name]="'filterText'" [name]="'filterText'" (keyup)="onFilter()" type="text"
          class="form-control unstyled" [attr.placeholder]="'label.input.filterbynameaccno' | translate" />
      </div>
      <div class="col-md-8">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="searchText" [attr.name]="'searchText'" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameAccNo' | translate"
            class="form-control unstyled" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="showClosed()" (ngModelChange)="showClosed.set($event)" />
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
              @for (client of visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="isHidden(client)">
                  <td class="pointer" (click)="routeTo(client.id)">{{ client.displayName }}</td>
                  <td class="pointer" (click)="routeTo(client.id)">{{ client.accountNo }}</td>
                  <td class="pointer" (click)="routeTo(client.id)">{{ client.externalId }}</td>
                  <td class="pointer" (click)="routeTo(client.id)">
                    <i class="fa fa-stop {{ client.status?.code | statusLookup }}" [ngbTooltip]="client.status?.value" placement="top"></i>
                    @if (client.subStatus?.description) {
                      <small>[{{ client.subStatus.description }}]</small>
                    }
                  </td>
                  <td class="pointer" (click)="routeTo(client.id)">{{ client.officeName }}</td>
                  <td class="pointer" (click)="routeTo(client.id)">{{ client.staffName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class ClientListComponent extends EntityList {
  protected readonly orderKey = 'displayName';
  protected readonly viewPath = '/viewclient/';
  protected readonly closedCode = 'clientStatusType.closed';

  /** ClientController has no `onFilter` (the template's ng-keyup calls an undefined function). */
  onFilter(): void {
    return;
  }

  protected loadPage(offset: number) {
    // clientResource.getAllClients: default params limit=1000 & status are overridden by offset/limit.
    return this.api.get(['clients'], { offset, limit: PER_PAGE });
  }

  protected searchQuery(): { resource: string } {
    return { resource: 'clients,clientIdentifiers' };
  }

  protected mapSearchResult(result: any): any {
    const client: any = { status: { value: result.entityStatus?.value, code: result.entityStatus?.code }, subStatus: {} };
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
  }
}

@Directive()
abstract class GroupingList extends EntityList {
  protected abstract readonly criteriaKey: string;
  private criteria!: ReturnType<typeof useSearchCriteria>;

  constructor() {
    super();
    this.criteria = useSearchCriteria(() => this.host.nativeElement, this.criteriaKeyFor());
  }

  protected abstract criteriaKeyFor(): string;

  override ngOnInit(): void {
    this.filterText.set(this.criteria.read());
    super.ngOnInit();
  }

  onFilter(): void {
    this.criteria.save(this.filterText());
  }

  protected loadPage(offset: number) {
    return this.api.get([this.criteriaKey], { offset, limit: PER_PAGE, paged: 'true', orderBy: 'name', sortOrder: 'ASC' });
  }

  protected searchQuery(): { resource: string } {
    // Both controllers search the "groups" resource (centers are groups in Fineract).
    return { resource: 'groups' };
  }

  protected abstract readonly entityType: string;

  protected mapSearchResult(result: any): any | null {
    if (result.entityType !== this.entityType) {
      return null;
    }
    return {
      name: result.entityName,
      id: result.entityId,
      accountNo: result.entityAccountNo,
      officeName: result.parentName,
      status: { value: result.entityStatus?.value, code: result.entityStatus?.code },
      subStatus: {},
      externalId: result.entityExternalId,
    };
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
              
  <form (submit)="search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="filterText()" (ngModelChange)="filterText.set($event)" [attr.name]="'filterText'" [name]="'filterText'" (keyup)="onFilter()" type="text"
          class="span form-control" [attr.placeholder]="'label.input.filterbynameorstatusoroffice' | translate" />
      </div>
      <div class="col-md-6">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="searchText" [attr.name]="'searchText'" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameExternalId' | translate"
            class="form-control" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="showClosed()" (ngModelChange)="showClosed.set($event)" />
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
              @for (group of visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="isHidden(group)">
                  <td class="pointer" (click)="routeTo(group.id)">{{ group.name }}</td>
                  <td class="pointer" (click)="routeTo(group.id)">{{ group.accountNo }}</td>
                  <td class="pointer" (click)="routeTo(group.id)">{{ group.externalId }}</td>
                  <td class="pointer" (click)="routeTo(group.id)">
                    <i class="fa fa-stop {{ group.status?.code | statusLookup }}" [ngbTooltip]="group.status?.value" placement="top"> </i>
                  </td>
                  <td (click)="routeTo(group.id)">{{ group.officeName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class GroupListComponent extends GroupingList {
  protected readonly orderKey = 'name';
  protected readonly viewPath = '/viewgroup/';
  // GroupController hides rows whose status is the *client* closed code (as in the original template).
  protected readonly closedCode = 'clientStatusType.closed';
  protected readonly criteriaKey = 'groups';
  protected readonly entityType = 'GROUP';
  protected criteriaKeyFor(): string {
    return 'groups';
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
              
  <form (submit)="search($event)" class="form-horizontal">
    <div class="form-group">
      <div class="col-md-4">
        <input ng-model="filterText" [ngModel]="filterText()" (ngModelChange)="filterText.set($event)" [attr.name]="'filterText'" [name]="'filterText'" (keyup)="onFilter()" type="text"
          class="span form-control" [attr.placeholder]="'label.input.filterbynameorstatusoroffice' | translate" />
      </div>
      <div class="col-md-8">
        <div class="input-group">
          <input data-ng-model="searchText" [(ngModel)]="searchText" [attr.name]="'searchText'" [name]="'searchText'" type="text" [attr.placeholder]="'label.input.searchByNameExternalId' | translate"
            class="form-control" />
          <span class="input-group-btn">
            <button class="btn btn-primary form-control">
              <span class="fa fa-search"></span>
            </button>
          </span>
          <div class="checkbox form-control">
            <label for="showAll">
              <input ng-model="showClosed" type="checkbox" id="showAll" name="showAll" [ngModel]="showClosed()" (ngModelChange)="showClosed.set($event)" />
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
              @for (center of visibleRows(); track $index) {
                <tr class="pointer-main" [class.ng-hide]="isHidden(center)">
                  <td class="pointer" (click)="routeTo(center.id)">{{ center.name }}</td>
                  <td class="pointer" (click)="routeTo(center.id)">{{ center.accountNo }}</td>
                  <td class="pointer" (click)="routeTo(center.id)">{{ center.externalId }}</td>
                  <td class="pointer" (click)="routeTo(center.id)">
                    <i class="fa fa-stop {{ center.status?.code | statusLookup }}" [ngbTooltip]="center.status?.value" placement="top"> </i>
                  </td>
                  <td class="pointer" (click)="routeTo(center.id)">{{ center.officeName }}</td>
                </tr>
              }
            </tbody>
          </table>
          <mifos-pagination [page]="page()" [totalItems]="total()" [itemsPerPage]="perPage" (pageChange)="getResultsPage($event)" />
        </div>
      </div>
    </div>
  `,
})
export class CenterListComponent extends GroupingList {
  protected readonly orderKey = 'name';
  protected readonly viewPath = '/viewcenter/';
  protected readonly closedCode = 'groupingStatusType.closed';
  protected readonly criteriaKey = 'centers';
  protected readonly entityType = 'CENTER';
  protected criteriaKeyFor(): string {
    return 'centers';
  }
}
