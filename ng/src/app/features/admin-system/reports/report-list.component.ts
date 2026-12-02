import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/reports` (S3-R033). Port of views/system/reports.html + ReportsController.js. */
@Component({
  selector: 'mifos-report-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './report-list.component.html',
})
export class ReportListComponent extends LegacyScreen implements OnInit {
  reports: Any[] = [];
  filterText = '';
  reverse: Any;
  readonly ReportsPerPage = 15;

  ngOnInit(): void {
    if (!this.searchCriteria['manrep']) {
      this.searchCriteria['manrep'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['manrep'] || '';
    this.resourceFactory.reportsResource.getReport().subscribe((data: Any) => (this.reports = data));
  }

  routeTo(id: number): void {
    this.location.path('/system/viewreport/' + id);
  }

  onFilter(): void {
    this.searchCriteria['manrep'] = this.filterText;
    this.saveSC();
  }
}
