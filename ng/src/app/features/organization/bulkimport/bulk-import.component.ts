import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { API_VERSION_PATH } from '../../../core/api-config';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { DateFormatPipe } from '../../../shared/pipes';
import { useLegacyFormat } from '../org-shared';
import { BULK_IMPORT_LINKS, BULK_IMPORT_SCREENS, BulkImportScreen } from './bulk-import.config';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Route `#/bulkimport` (S2-R055). Port of bulkimport.html (static list of import screens). */
@Component({
  selector: 'mifos-bulk-import-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ 'label.anchor.bulkimport' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="row">
            @for (column of links; track $index) {
              <div class="col-sm-6 col-md-6">
                <div class="list-group">
                  @for (link of column; track link.href) {
                    <a class="list-group-item list-group-item-action" [attr.href]="link.href" [mifosHasPermission]="'READ_OFFICE'">
                      <h4 class="mt-0 mb-1">
                        <i class="{{ link.icon }} icon-large"></i>&nbsp;&nbsp;{{ link.label | translate }}
                      </h4>
                    </a>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class BulkImportHomeComponent {
  readonly links = BULK_IMPORT_LINKS;
}

/**
 * Routes `#/bulkimport<entity>` (S2-R037..R054). One component for the 18 legacy BulkImport*Controller screens:
 * template download (with the office/staff/legal-form query string built exactly like the legacy `first.queryParams`),
 * file upload (multipart `file`, `locale`, `dateFormat`) and the import documents table.
 */
@Component({
  selector: 'mifos-bulk-import',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [FormsModule, TranslatePipe, ApiValidateComponent, ChosenDirective, HasPermissionDirective, DateFormatPipe, ...LEGACY_SELECT],
  template: `
    @let c = cfg();
    <div class="col-md-12">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/bulkimport">{{ 'label.anchor.bulkimport' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ c.anchor | translate }}</li>
      </ul>
      <mifos-api-validate />

      <div style="margin-top:20px;" class="card border">
        <div class="card-header">
          <h3 class="card-title">{{ c.templateHeading | translate }}</h3>
        </div>
        <div class="card-body">
          <div class="mb-3 row mx-0">
            @if (c.offices === 'none') {
              <form [attr.name]="c.formName" class="form-inline px-0" role="form">
                <a target="_blank" class="btn btn-primary" [attr.href]="downloadHref()" [mifosHasPermission]="c.downloadPermission"
                  ><i class="fa fa-cloud-download"></i>{{ 'label.button.download' | translate }}</a
                >
              </form>
            } @else if (c.clients) {
              <div class="col-md-12">
                <form [attr.name]="c.formName" role="form">
                  <div class="row mb-3">
                    <label class="col-1" style="margin-top: 9px;" for="officeId">{{ 'label.input.office' | translate }}</label>
                    <div class="col-2">
                      <select ng-model="formData.officeId" id="officeId" name="officeId" class="form-select" chosen="offices()" [mifosChosen]="offices()" [ngModel]="officeId" (ngModelChange)="officeId = $event; changeOffice()">
                        <option [ngValue]="null">--{{ 'label.menu.selectoffice' | translate }}--</option>
                        @for (o of offices(); track o.id) {
                          <option [ngValue]="o.id">{{ o.name }}</option>
                        }
                      </select>
                    </div>
                    <label class="col-1" style="margin-top: 9px; margin-left:40px;" for="staffId">{{ 'label.input.staff' | translate }}</label>
                    <div class="col-2">
                      <select ng-model="formData.staffId" id="staffId" name="staffId" class="form-select" chosen="staffs()" [mifosChosen]="staffs()" [ngModel]="staffId" (ngModelChange)="staffId = $event; changeStaff()">
                        <option [ngValue]="null">--{{ 'label.menu.selectloanofficer' | translate }}--</option>
                        @for (s of staffs(); track s.id) {
                          <option [ngValue]="s.id">{{ s.displayName }}</option>
                        }
                      </select>
                    </div>
                    <label class="col-2" style="margin-top: 9px;margin-left:40px;" for="legalForm">{{ 'label.input.legalForm' | translate }}</label>
                    <div class="col-2">
                      <select id="legalForm" name="legalForm" class="form-select" [ngModel]="legalForm" (ngModelChange)="legalForm = $event; changeLegalForm()" required>
                        <option [ngValue]="null">--{{ 'label.menu.legalForm' | translate }}----</option>
                        <option [ngValue]="'label.input.legalformentity' | translate">{{ 'label.input.legalformentity' | translate }}</option>
                        <option [ngValue]="'label.input.legalformperson' | translate">{{ 'label.input.legalformperson' | translate }}</option>
                      </select>
                    </div>
                    <div class="col-1">
                      <a target="_blank" class="btn btn-primary" [attr.href]="downloadHref()" [mifosHasPermission]="c.downloadPermission"
                        ><i class="fa fa-cloud-download"></i>{{ 'label.button.download' | translate }}</a
                      >
                    </div>
                  </div>
                </form>
              </div>
            } @else {
              <form [attr.name]="c.formName" role="form" class="px-0">
                <div class="mb-3 row mx-0">
                  <label class="form-label col-sm-2" for="officeId">
                    {{ c.officeLabel! | translate }}
                  </label>
                  <div class="col-sm-3">
                    <div>
                      <select ng-model="formData.officeId" id="officeId" name="officeId" class="form-select" chosen="offices()" [mifosChosen]="offices()" [ngModel]="officeId" (ngModelChange)="officeId = $event; changeOffice()">
                        <option [ngValue]="null">--{{ 'label.menu.selectoffice' | translate }}--</option>
                        @for (o of offices(); track o.id) {
                          <option [ngValue]="o.id">{{ o.name }}</option>
                        }
                      </select>
                    </div>
                  </div>
                  &nbsp; &nbsp; &nbsp;
                  @if (c.hasStaff) {
                    <label class="form-label col-sm-2" for="staffId">{{ 'label.input.staff' | translate }}</label>
                    <div class="col-sm-3">
                      <select ng-model="formData.staffId" id="staffId" name="staffId" class="form-select" chosen="staffs()" [mifosChosen]="staffs()" [ngModel]="staffId" (ngModelChange)="staffId = $event; changeStaff()">
                        <option [ngValue]="null">--{{ 'label.menu.selectloanofficer' | translate }}--</option>
                        @for (s of staffs(); track s.id) {
                          <option [ngValue]="s.id">{{ s.displayName }}</option>
                        }
                      </select>
                    </div>
                  }
                  <a target="_blank" class="btn btn-primary col-auto px-0" [attr.href]="downloadHref()" [mifosHasPermission]="c.downloadPermission"
                    ><i class="fa fa-cloud-download"></i>{{ 'label.button.download' | translate }}</a
                  >
                </div>
              </form>
            }
          </div>
        </div>
      </div>
      <div class="card border">
        <div class="card-header">
          <h3 class="card-title">{{ c.anchor | translate }}</h3>
        </div>
        <div class="card-body">
          <div class="mb-3">
            <form class="form-inline row mx-0" role="form">
              <label class="form-label col-sm-2" for="file">{{ 'label.input.selectexcelfile' | translate }}<span class="required">*</span></label>
              <div class="col-sm-2">
                <input type="file" id="file" accept=".xls,.xlsx" class="form-control btn btn-outline-secondary" (change)="onFileSelect($event)" />
              </div>
              <button style="margin-left:10px;" type="button" class="form-control btn btn-primary col-sm-2" (click)="upload()">
                {{ 'label.button.upload' | translate }}
              </button>
            </form>
          </div>
          @if (c.clients) {
            <div style="margin-left:700px;color:red">
              <label>Please retain the value Entity/Person in the filename</label>
            </div>
          }
        </div>
      </div>

      <div class="card border">
        <div class="card-header">
          <h3 class="card-title">{{ 'label.heading.documents' | translate }}</h3>
          <button style="margin-left:1050px;" type="button" class="btn btn-primary" (click)="refreshImportTable()">
            <i class="fa fa-repeat "></i> {{ 'label.button.refresh' | translate }}
          </button>
        </div>
        <div class="card-body">
          <table class="table">
            <thead>
              <tr class="graybg">
                <th>{{ 'label.heading.name' | translate }}</th>
                <th>{{ 'label.heading.importtime' | translate }}</th>
                <th>{{ 'label.heading.endtime' | translate }}</th>
                <th>{{ 'label.heading.completed' | translate }}</th>
                <th>{{ 'label.heading.totalrecords' | translate }}</th>
                <th>{{ 'label.heading.successcount' | translate }}</th>
                <th>{{ 'label.heading.failurecount' | translate }}</th>
                <th>{{ 'label.button.download' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (imp of imports(); track $index) {
                <tr [class.bg-success-subtle]="imp.completed" [class.bg-danger-subtle]="!imp.completed">
                  <td>{{ imp.name }}</td>
                  <td>{{ imp.importTime | dateFormat }}</td>
                  <td>{{ imp.endTime | dateFormat }}</td>
                  <td>{{ imp.completed }}</td>
                  <td>{{ imp.totalRecords }}</td>
                  <td>{{ imp.successCount }}</td>
                  <td>{{ imp.failureCount }}</td>
                  <td [class.ng-hide]="!imp.completed">
                    <a target="_blank" [attr.href]="hostUrl() + imp.docUrl" [mifosHasPermission]="'READ_DOCUMENT'" aria-label="Download"><i class="fa fa-cloud-download"></i></a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="clearfix"></div>
    </div>
  `,
})
export class BulkImportComponent implements OnInit {
  /** The route path, e.g. `/bulkimportclients`. */
  readonly path = input<string>('');
  private readonly http = inject(HttpClient);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();

  readonly cfg = computed<BulkImportScreen>(() => BULK_IMPORT_SCREENS[this.path()] ?? BULK_IMPORT_SCREENS['/bulkimportoffices']);
  readonly offices = signal<any[]>([]);
  readonly staffs = signal<any[]>([]);
  readonly imports = signal<any[]>([]);
  readonly queryParams = signal('&');
  officeId: number | null = null;
  staffId: number | null = null;
  legalForm: string | null = null;
  private file: File | null = null;
  private clientEntityType: string | null = null;

  /** `$rootScope.hostUrl` (the API base the legacy app resolved) and `$rootScope.tenantIdentifier`. */
  hostUrl(): string {
    return this.bridge.get<any>('$rootScope')?.hostUrl ?? '';
  }
  private tenant(): string {
    return this.bridge.get<any>('$rootScope')?.tenantIdentifier ?? '';
  }

  /** `{{hostUrl}}{{first.templateUrl}}{{first.queryParams}}` (offices omits the query string). */
  downloadHref(): string {
    const base =
      this.hostUrl() + API_VERSION_PATH + this.cfg().template + '?tenantIdentifier=' + this.tenant() + '&locale=' + this.fmt.locale() + '&dateFormat=' + this.fmt.df();
    return this.cfg().offices === 'none' ? base : base + this.queryParams();
  }

  ngOnInit(): void {
    const c = this.cfg();
    if (c.offices === 'offices') {
      this.http.get<any[]>(API_VERSION_PATH + '/offices').subscribe((d) => this.offices.set(d));
    } else if (c.offices === 'clientTemplate' || c.offices === 'centerTemplate') {
      const url = API_VERSION_PATH + (c.offices === 'clientTemplate' ? '/clients/template' : '/centers/template');
      this.http.get<any>(url, { params: { staffInSelectedOfficeOnly: 'true' } }).subscribe((d) => {
        this.offices.set(d.officeOptions ?? []);
        this.staffs.set(d.staffOptions ?? []);
      });
    }
    this.refreshImportTable();
  }

  changeOffice(): void {
    const c = this.cfg();
    if (this.officeId) {
      if (c.staffRefresh) {
        const url = API_VERSION_PATH + (c.staffRefresh === 'clients' ? '/clients/template' : '/centers/template');
        this.http
          .get<any>(url, { params: { officeId: String(this.officeId), staffInSelectedOfficeOnly: 'true' } })
          .subscribe((d) => this.staffs.set(d.staffOptions ?? []));
      }
      const q = this.queryParams();
      if (q.indexOf('officeId') === -1) {
        this.queryParams.set(q + (c.officeNoAmp ? 'officeId=' : '&officeId=') + this.officeId);
      } else {
        this.queryParams.set(q.replace(/&officeId=\d+/i, '&officeId=' + this.officeId));
      }
    } else {
      this.queryParams.set('&');
    }
  }

  changeStaff(): void {
    const q = this.queryParams();
    if (this.staffId) {
      this.queryParams.set(q.indexOf('staffId') === -1 ? q + '&staffId=' + this.staffId : q.replace(/&staffId=\d+/i, '&staffId=' + this.staffId));
    } else {
      this.queryParams.set(this.officeId ? '&officeId=' + this.officeId : '&');
    }
  }

  changeLegalForm(): void {
    if (!this.legalForm) {
      return;
    }
    const value = this.legalForm === 'Person' ? 'CLIENTS_PERSON' : this.legalForm === 'Entity' ? 'CLIENTS_ENTTTY' : undefined;
    const q = this.queryParams();
    this.queryParams.set(
      q.indexOf('legalFormType') === -1 ? q + '&legalFormType=' + value : q.replace(/&legalFormType=\w+/i, '&legalFormType=' + value),
    );
  }

  onFileSelect(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
    if (this.cfg().clients && this.file) {
      const name = this.file.name.toLowerCase();
      this.clientEntityType = name.indexOf('person') !== -1 ? 'CLIENTS_PERSON' : name.indexOf('entity') !== -1 ? 'CLIENTS_ENTTTY' : null;
    }
  }

  refreshImportTable(): void {
    this.http.get<any[]>(API_VERSION_PATH + '/imports', { params: { entityType: this.cfg().entityType } }).subscribe((data) => {
      for (const row of data) {
        row.docUrl = API_VERSION_PATH + '/imports/downloadOutputTemplate?importDocumentId=' + row.importId + '&tenantIdentifier=' + this.tenant();
      }
      this.imports.set(data);
    });
  }

  /** `Upload.upload({url, data: {file, locale, dateFormat}})` (ng-file-upload multipart). */
  upload(): void {
    const form = new FormData();
    if (this.file) {
      form.append('file', this.file);
    }
    form.append('locale', this.fmt.locale());
    form.append('dateFormat', this.fmt.df());
    const url = API_VERSION_PATH + this.cfg().upload + (this.cfg().clients ? String(this.clientEntityType) : '');
    this.http.post(url, form).subscribe({ next: () => undefined, error: () => undefined });
  }
}
