import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject } from '@angular/core';
import { tap } from 'rxjs';
import { TypeaheadDirective } from '../../../shared/ui-bootstrap';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AuditApi, AuditEntry, AuditSearch, AuditSearchTemplate } from './audit.api';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { OffsetPager } from '../../../shared/offset-pager';
import { autofocus, sameOption } from '../../../shared/forms';
import { injectDateFormatter } from '../../../shared/format/format.service';

/** The search filters (`formData`) of the audit screen. */
interface AuditFilters {
  user?: number | string | null;
  status?: number | string | null;
  action?: string | null;
  resourceId?: number | string | null;
  entity?: string | null;
  checkedBy?: string | null;
}

/** Search memory slots (`searchCriteria.audit`): user, maker from, checker from, status, action, resource id, maker to, checker to, entity, checker. */
type AuditMemory = (string | number | null)[];

/** Route `#/audit` (S3-R043). Port of views/system/audit.html + AuditController.js (search, paging, CSV export). */
@Component({
  selector: 'mifos-audit-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS, TypeaheadDirective],
  templateUrl: './audit-list.component.html',
})
export class AuditListComponent implements OnInit {
  private readonly api = inject(AuditApi);
  private readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly criteria = inject(SearchCriteriaService);
  private readonly formatDate = injectDateFormatter();
  readonly sameOption = sameOption;
  formData: AuditFilters = {};
  isCollapsed = true;
  /** Date filters: first/second = made from/to, third/fourth = checked from/to. */
  date: { first?: Date | string | null; second?: Date | string | null; third?: Date | string | null; fourth?: Date | string | null } = {};
  audit!: OffsetPager<AuditEntry>;
  searchData: { pageItems?: AuditEntry[] } = {};
  template: AuditSearchTemplate | undefined;
  displayResults: boolean | undefined;
  flag: boolean | undefined;
  csvData: unknown[][] = [];
  minDate: Date | undefined;

  /** uib-typeahead `users.username as users.username for users in template.appUsers | filter:$viewValue | limitTo:8`
   * → shared `mifosTypeahead` (ui-bootstrap popup markup, filtering and 8-item limit). */
  usernames: string[] = [];

  ngOnInit(): void {
    this.api.searchTemplate().subscribe((data) => {
      this.template = data;
      this.usernames = (data?.appUsers ?? []).map((u) => u.username);
    });
    const sc = this.criteria.all();
    if (!sc['audit']) {
      sc['audit'] = [null, null, null, null, null, null, null, null, null, null];
      this.criteria.save();
    }
    const a = sc['audit'] as AuditMemory;
    this.formData.user = a[0];
    this.date.first = a[1] as string | null;
    this.date.third = a[2] as string | null;
    this.formData.status = a[3];
    if (a[4]) this.formData.action = a[4] as string;
    this.formData.resourceId = a[5];
    this.date.second = a[6] as string | null;
    this.date.fourth = a[7] as string | null;
    if (a[8]) this.formData.entity = a[8] as string;
    if (a[9]) this.formData.checkedBy = a[9] as string;
    this.searchAudit();
    autofocus(this.host.nativeElement);
  }

  routeTo(id: number): void {
    this.nav.go('viewaudit/' + id);
  }

  viewUser(item: { id: number }): void {
    this.formData.user = item.id;
  }

  onUserSelected(username: string): void {
    const user = (this.template?.appUsers ?? []).find((u) => u.username === username);
    if (user) {
      // typeahead-on-select runs after the model is set to the username
      setTimeout(() => this.viewUser(user));
    }
  }

  private readonly fetchPage = (offset: number, limit: number) => {
    this.isCollapsed = true;
    this.displayResults = true;
    // date format not used here since the underlying api does not support localization of dates
    const d = (v: unknown) => this.formatDate(v, 'yyyy-MM-dd');
    const params: AuditSearch = { offset, limit, paged: true };
    const a = this.criteria.all()['audit'] as AuditMemory;
    if (this.formData.user) {
      if (this.formData.user != parseInt(String(this.formData.user), 10)) {
        for (const u of this.template?.appUsers ?? []) {
          if (this.formData.user == u.username) this.formData.user = u.id;
        }
      }
      params.makerId = this.formData.user;
      a[0] = params.makerId ?? null;
    } else a[0] = null;
    if (this.date.first) {
      params.makerDateTimeFrom = d(this.date.first);
      a[1] = params.makerDateTimeFrom;
    } else a[1] = null;
    if (this.date.third) {
      params.checkerDateTimeFrom = d(this.date.third);
      a[2] = params.checkerDateTimeFrom;
    } else a[2] = null;
    if (this.formData.status) {
      params.processingResult = this.formData.status;
      a[3] = params.processingResult;
    } else a[3] = null;
    if (this.formData.action) {
      params.actionName = this.formData.action;
      a[4] = params.actionName;
    } else a[4] = null;
    if (this.formData.resourceId) {
      params.resourceId = this.formData.resourceId;
      a[5] = params.resourceId;
    } else a[5] = null;
    if (this.date.second) {
      params.makerDateTimeTo = d(this.date.second);
      a[6] = params.makerDateTimeTo;
    } else a[6] = null;
    if (this.date.fourth) {
      params.checkerDateTimeTo = d(this.date.fourth);
      a[7] = params.checkerDateTimeTo;
    } else a[7] = null;
    if (this.formData.entity) {
      params.entityName = this.formData.entity;
      a[8] = params.entityName;
    } else a[8] = null;
    if (this.formData.checkedBy) {
      params.checkerId = this.formData.checkedBy;
      a[9] = params.checkerId;
    } else a[9] = null;
    this.criteria.save();
    return this.api.search(params).pipe(
      tap((data) => {
        this.searchData.pageItems = data.pageItems;
        this.flag = data.pageItems?.length !== 0;
        this.csvData = [['Id', 'Resource Id', 'Status', 'Office', 'Made on', 'Maker', 'Checked on', 'Checker', 'Entity', 'Action', 'Client']];
        for (const i of data.pageItems) {
          this.csvData.push([
            i.id,
            i.resourceId,
            i.processingResult,
            i.officeName,
            this.formatDate(i.madeOnDate, 'yyyy-MM-dd'),
            i.maker,
            this.formatDate(i.checkedOnDate, 'yyyy-MM-dd hh:mm:ss'),
            i.checker,
            i.entityName,
            i.actionName,
            i.clientName,
          ]);
        }
      }),
    );
  };

  clearFilters(): void {
    this.formData.user = null;
    this.date.first = null;
    this.date.third = null;
    this.formData.status = null;
    this.formData.action = '';
    this.formData.resourceId = null;
    this.date.second = null;
    this.date.fourth = null;
    this.formData.entity = '';
    this.formData.checkedBy = '';
  }

  searchAudit(): void {
    this.audit = new OffsetPager(this.fetchPage, 14);
  }

  /** ng-csv: `data:text/csv` URI of `csvData` (same encoding as the legacy directive). */
  csvHref(): string {
    let csv = 'data:text/csv;charset=utf-8,';
    this.csvData.forEach((row, index) => {
      const line = '"' + row.join('","') + '"';
      csv += index < this.csvData.length ? line + '\n' : line;
    });
    return encodeURI(csv);
  }
}
