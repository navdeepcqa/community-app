import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, quiet } from '../reports-common';
import { ReportListEntry, ReportsApi } from './reports.api';

/** `#/reports/:type` → the run-reports request (category per type). */
export const REPORT_CATEGORIES: Record<string, string> = {
  clients: 'Client',
  loans: 'Loan',
  savings: 'Savings',
  funds: 'Fund',
  accounting: 'Accounting',
};

/** The API lists a report once per parameter; keep the first of each consecutive run of the same report id. */
export function uniqueReports(data: ReportListEntry[]): ReportListEntry[] {
  const reports: ReportListEntry[] = [];
  let prevId: number | undefined;
  for (const r of data) {
    if (r.report_id != prevId) {
      reports.push(r);
    }
    prevId = r.report_id;
  }
  return reports;
}

/**
 * `#/reports/:type` (S9-R008). Port of `views/reports/view_reports.html` + ViewReportsController: the reports of a
 * category (or all), name filter kept in `searchCriteria.reports`, triggered reports hidden, 15 per page; a row opens
 * `#/run_report/<name>?reportId=…&type=…`.
 */
@Component({
  selector: 'mifos-r-view-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './view-reports.html',
})
export class ViewReportsComponent implements OnInit {
  readonly reportType = input<string | null>(null, { alias: 'type' });
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly criteria = inject(SearchCriteriaService);
  private readonly translate = inject(TranslateService);

  reports: ReportListEntry[] = [];
  type = '';
  filterText = this.criteria.read('reports');
  readonly ReportsPerPage = 15;
  readonly reverse: boolean | undefined = undefined;
  page = 1;

  ngOnInit(): void {
    const t = this.reportType() ?? '';
    this.type = t.replace(t[0], (t[0] ?? '').toUpperCase()) + ' ' + 'Reports';
    if (t == 'all') {
      quiet(this.api.reportList({ reportSource: 'FullReportList', parameterType: true, genericResultSet: false }), (d) => (this.reports = uniqueReports(d)));
    } else if (REPORT_CATEGORIES[t]) {
      quiet(
        this.api.reportList({ reportSource: 'reportCategoryList', R_reportCategory: REPORT_CATEGORIES[t], parameterType: true, genericResultSet: false }),
        (d) => (this.reports = uniqueReports(d)),
      );
    }
  }

  readonly filterByReportSubType = (report: ReportListEntry): boolean => !(report.report_subtype === 'Triggered');

  routeTo(report: ReportListEntry): void {
    this.nav.go('/run_report/' + report.report_name, { reportId: report.report_id, type: report.report_type });
  }

  /** "Top": scroll to the anchor above the list (`$location.hash(id); $anchorScroll()`). */
  scrollto(link: string): void {
    document.getElementById(link)?.scrollIntoView();
  }

  /** The filter box: every report gets its translated name, then the filter text is saved. */
  addLocaleReportName(): void {
    // The controller read `reports[0]` unguarded: with no reports it stopped there (nothing saved).
    if (!this.reports.length) {
      return;
    }
    if (this.reports[0].report_locale_name == undefined) {
      for (const r of this.reports) {
        r.report_locale_name = this.translate.instant(r.report_name);
      }
    }
    this.onFilter();
  }

  onFilter(): void {
    this.criteria.write('reports', this.filterText);
  }
}
