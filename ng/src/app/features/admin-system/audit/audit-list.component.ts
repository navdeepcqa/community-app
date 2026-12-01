import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { TypeaheadDirective } from '../../../shared/ui-bootstrap';
import { legacyPaginate } from '../legacy-paginator';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/audit` (S3-R043). Port of views/system/audit.html + AuditController.js (search, paging, CSV export). */
@Component({
  selector: 'mifos-audit-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS, TypeaheadDirective],
  templateUrl: './audit-list.component.html',
})
export class AuditListComponent extends LegacyScreen implements OnInit {
  formData: Any = [];
  isCollapsed = true;
  date: Any = {};
  audit: Any = [];
  searchData: Any = [];
  template: Any;
  displayResults: Any;
  flag: Any;
  row: Any[] = [];
  csvData: Any[] = [];
  minDate: Any;

  /** uib-typeahead `users.username as users.username for users in template.appUsers | filter:$viewValue | limitTo:8`
   * → shared `mifosTypeahead` (ui-bootstrap popup markup, filtering and 8-item limit). */
  usernames: string[] = [];

  ngOnInit(): void {
    this.resourceFactory.auditResource.get({ templateResource: 'searchtemplate' }).subscribe((data: Any) => {
      this.template = data;
      this.usernames = (data?.appUsers ?? []).map((u: Any) => u.username);
    });
    const sc = this.searchCriteria;
    if (!sc['audit']) {
      sc['audit'] = [null, null, null, null, null, null, null, null, null, null];
      this.saveSC();
    }
    const a = sc['audit'];
    this.formData.user = a[0];
    this.date.first = a[1];
    this.date.third = a[2];
    this.formData.status = a[3];
    if (a[4]) this.formData.action = a[4];
    this.formData.resourceId = a[5];
    this.date.second = a[6];
    this.date.fourth = a[7];
    if (a[8]) this.formData.entity = a[8];
    if (a[9]) this.formData.checkedBy = a[9];
    this.searchAudit();
    this.autofocus();
  }

  routeTo(id: number): void {
    // legacy: location.path('viewaudit/' + id) (no leading slash; $location adds it)
    this.location.path('/viewaudit/' + id);
  }

  viewUser(item: Any): void {
    this.formData.user = item.id;
  }

  onUserSelected(username: string): void {
    const user = (this.template?.appUsers ?? []).find((u: Any) => u.username === username);
    if (user) {
      // typeahead-on-select runs after the model is set to the username
      setTimeout(() => this.viewUser(user));
    }
  }

  private fetchFunction = (offset: number, limit: number, callback: (data: Any) => void): void => {
    this.isCollapsed = true;
    this.displayResults = true;
    // date format not used here since the underlying api does not support localization of dates
    const d = (v: Any) => this.dateFilter(v, 'yyyy-MM-dd');
    const params: Any = { offset, limit, paged: true };
    const a = this.searchCriteria['audit'];
    if (this.formData.user) {
      if (this.formData.user != parseInt(this.formData.user, 10)) {
        for (const u of this.template.appUsers) {
          if (this.formData.user == u.username) this.formData.user = u.id;
        }
      }
      params.makerId = this.formData.user;
      a[0] = params.makerId;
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
    this.saveSC();
    this.resourceFactory.auditResource.search(params).subscribe((data: Any) => {
      this.searchData.pageItems = data.pageItems;
      this.flag = this.searchData.pageItems == '' ? false : true;
      this.csvData = [['Id', 'Resource Id', 'Status', 'Office', 'Made on', 'Maker', 'Checked on', 'Checker', 'Entity', 'Action', 'Client']];
      for (const i of this.searchData.pageItems) {
        this.row = [
          i.id,
          i.resourceId,
          i.processingResult,
          i.officeName,
          this.dateFilter(i.madeOnDate, 'yyyy-MM-dd'),
          i.maker,
          this.dateFilter(i.checkedOnDate, 'yyyy-MM-dd hh:mm:ss'),
          i.checker,
          i.entityName,
          i.actionName,
          i.clientName,
        ];
        this.csvData.push(this.row);
      }
      callback(data);
    });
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
    this.audit = legacyPaginate(this.fetchFunction, 14);
  }

  /** ng-csv: `data:text/csv` URI of `csvData` (same encoding as the legacy directive). */
  csvHref(): string {
    let csv = 'data:text/csv;charset=utf-8,';
    this.csvData.forEach((row: Any, index: number) => {
      const fields = Array.isArray(row) ? row : Object.values(row);
      const line = '"' + fields.join('","') + '"';
      csv += index < this.csvData.length ? line + '\n' : line;
    });
    return encodeURI(csv);
  }
}
