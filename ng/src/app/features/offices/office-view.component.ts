import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { DateFormatPipe, DotRemovePipe, PrettifyDataTableColumnPipe } from '../../shared/pipes';
import { DataTable, DataTableDetails, Office, OfficesApi } from './offices.api';

export interface DataTableView {
  details: DataTableDetails;
  isData: boolean;
  isMultirow: boolean;
  showAdd: boolean;
  showEdit: boolean;
  singleRow: { key: string; value: unknown }[];
}

/** Same post-processing as ViewOfficeController.dataTableChange (code values, single/multi-row). */
export function toDataTableView(data: DataTableDetails): DataTableView {
  const isData = data.data.length > 0;
  const isMultirow = data.columnHeaders[0]?.columnName === 'id';
  data.columnHeaders.forEach((header, i) => {
    if (header.columnCode) {
      for (const cv of header.columnValues ?? []) {
        for (const d of data.data) {
          if (d.row[i] == cv.id) {
            d.row[i] = cv.value;
          }
        }
      }
    }
  });
  const singleRow: { key: string; value: unknown }[] = [];
  if (isData && !isMultirow) {
    data.columnHeaders.forEach((header, i) => singleRow.push({ key: header.columnName, value: data.data[0].row[i] }));
  }
  return { details: data, isData, isMultirow, showAdd: !isData || isMultirow, showEdit: isData && !isMultirow, singleRow };
}

/**
 * Route `#/viewoffice/:id` (S1-R007). Port of views/organization/viewoffice.html + ViewOfficeController.js:
 * General tab (parent office, opened on, decorated name, external id, Edit for UPDATE_OFFICE) and one tab per
 * `m_office` data table with add/edit/delete-all and row navigation.
 */
@Component({
  selector: 'mifos-office-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, HasPermissionDirective, DateFormatPipe, DotRemovePipe, PrettifyDataTableColumnPipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/offices">{{ 'label.anchor.manageoffices' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ office()?.name }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="overflowhidden marginbottom0 scrollable">
            <ul class="nav nav-tabs" role="tablist">
              <li [class.active]="activeTab() === null" role="presentation" class="nav-item">
                <a href="" role="tab" [attr.aria-selected]="activeTab() === null" (click)="selectGeneral($event)" class="nav-link" [class.active]="activeTab() === null">{{
                  'label.heading.general' | translate
                }}</a>
              </li>
              @for (table of dataTables(); track table.registeredTableName) {
                <li
                  [class.active]="activeTab() === table.registeredTableName"
                  role="presentation"
                  [mifosHasPermission]="'READ_' + table.registeredTableName" class="nav-item"
                >
                  <a href="" role="tab" [attr.aria-selected]="activeTab() === table.registeredTableName" (click)="selectTable(table, $event)" class="nav-link" [class.active]="activeTab() === table.registeredTableName">{{
                    table.registeredTableName
                  }}</a>
                </li>
              }
            </ul>
            <div class="tab-content">
              @if (activeTab() === null) {
                <div class="tab-pane active">
                  <div class="container-fluid row mx-0">
                    <div class="col-md-12 col-sm-12">
                      <div class="row primarydiv">
                        <div class="float-end px-0 ms-auto">
                          <div class="btn-group">
                            <a [attr.href]="'#/editoffice/' + (office()?.id ?? '')" class="btn btn-primary" [mifosHasPermission]="'UPDATE_OFFICE'"
                              ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                            >
                          </div>
                        </div>
                      </div>
                      <h3><strong>{{ office()?.name }}</strong></h3>
                      <table class="table-bordered table view-table" style="width: 350px">
                        <tr>
                          <td>{{ 'label.heading.parentoffice' | translate }}</td>
                          <td>{{ office()?.parentName }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.openedon' | translate }}</td>
                          <td>{{ office()?.openingDate | dateFormat }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.namedecorated' | translate }}</td>
                          <td>{{ office()?.nameDecorated | dotRemove }}</td>
                        </tr>
                        <tr>
                          <td>{{ 'label.heading.externalid' | translate }}</td>
                          <td>{{ office()?.externalId }}</td>
                        </tr>
                      </table>
                    </div>
                  </div>
                </div>
              } @else {
                <div class="tab-pane active">
                  @let t = activeTab()!;
                  @let v = tableView();
                  <div class="mb-3 float-end">
                    @if (v?.showAdd) {
                      <a [attr.href]="'#/makedatatableentry/' + t + '/' + office()?.id + '?fromEntity=office'" class="btn btn-primary" [mifosHasPermission]="'CREATE_' + t"
                        ><i class="fa fa-plus "></i>&nbsp;&nbsp;{{ 'label.button.add' | translate }}</a
                      >
                    }
                    @if (v?.showEdit) {
                      <a [attr.href]="'#/viewsingledatatableentry/' + t + '/' + office()?.id + '?mode=edit'" class="btn btn-primary" [mifosHasPermission]="'UPDATE_' + t"
                        ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                      >
                    }
                    @if (v?.isData) {
                      <a class="btn btn-danger" href="" (click)="deleteAll(t, $event)" [mifosHasPermission]="'DELETE_' + t"
                        ><i class="fa fa-trash-o"></i>&nbsp;&nbsp;{{ 'label.button.deleteall' | translate }}</a
                      >
                    }
                  </div>
                  <br />
                  <br />
                  @if (v?.isData) {
                    <div>
                      @if (v!.isMultirow) {
                        <table class="table">
                          <thead>
                            @for (column of v!.details.columnHeaders; track $index) {
                              <th>{{ column.columnName | prettifyDataTableColumn }}</th>
                            }
                          </thead>
                          <tbody>
                            @for (data of v!.details.data; track $index) {
                              <tr class="pointer-main">
                                @for (cell of data.row; track $index) {
                                  <td class="pointer" (click)="viewDataTable(t, data.row)">{{ cell }}</td>
                                }
                              </tr>
                            }
                          </tbody>
                        </table>
                      } @else {
                        <table class="table table-bordered width450px">
                          @for (value of v!.singleRow; track $index) {
                            <tr>
                              <td class="graybg table-font-nav">{{ value.key | prettifyDataTableColumn }}</td>
                              <td><span class="padded-td">{{ value.value }}</span></td>
                            </tr>
                          }
                        </table>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OfficeViewComponent implements OnInit {
  readonly officeId = input.required<string | number>();
  private readonly api = inject(OfficesApi);
  private readonly bridge = inject(LegacyBridgeService);

  readonly office = signal<Office | null>(null);
  readonly dataTables = signal<DataTable[]>([]);
  readonly activeTab = signal<string | null>(null);
  readonly tableView = signal<DataTableView | null>(null);

  ngOnInit(): void {
    this.api.get(this.officeId()).subscribe({ next: (data) => this.office.set(data), error: () => undefined });
    this.api.dataTables().subscribe({ next: (data) => this.dataTables.set(data), error: () => undefined });
  }

  selectGeneral(event: Event): void {
    event.preventDefault();
    this.activeTab.set(null);
  }

  selectTable(table: DataTable, event: Event): void {
    event.preventDefault();
    this.activeTab.set(table.registeredTableName);
    this.tableView.set(null);
    this.api
      .dataTableDetails(table.registeredTableName, this.officeId())
      .subscribe({ next: (data) => this.tableView.set(toDataTableView(data)), error: () => undefined });
  }

  deleteAll(name: string, event: Event): void {
    event.preventDefault();
    this.api.deleteDataTableEntries(name, this.officeId()).subscribe({ next: () => this.bridge.reloadRoute(), error: () => undefined });
  }

  viewDataTable(name: string, row: unknown[]): void {
    const id = this.office()?.id;
    if (this.tableView()?.isMultirow) {
      this.bridge.navigate('/viewdatatableentry/' + name + '/' + id + '/' + row[0]);
    } else {
      this.bridge.navigate('/viewsingledatatableentry/' + name + '/' + id);
    }
  }
}
