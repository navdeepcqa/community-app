import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Report, ReportsApi } from './reports.api';
import { NavigationService } from '../../../core/navigation.service';
import { injectFilterMemory } from '../../../core/search-criteria.service';

/** Route `#/reports` (S3-R033). Port of views/system/reports.html + ReportsController.js. */
@Component({
  selector: 'mifos-report-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './report-list.component.html',
})
export class ReportListComponent implements OnInit {
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(NavigationService);
  private readonly memory = injectFilterMemory('manrep');
  reports: Report[] = [];
  filterText = '';
  reverse = false;
  readonly ReportsPerPage = 15;
  pager = { page: 1 };

  ngOnInit(): void {
    this.filterText = this.memory.read();
    this.api.list().subscribe((data) => (this.reports = data));
  }

  routeTo(id: number): void {
    this.nav.go('/system/viewreport/' + id);
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
