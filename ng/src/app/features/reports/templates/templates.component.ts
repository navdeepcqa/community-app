import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, quiet } from '../reports-common';
import { TemplateData, TemplatesApi } from './templates.api';

/**
 * `#/templates` (S9-R001). Port of `views/templates/templates.html` + TemplateController: list filtered by any field,
 * filter text kept in `searchCriteria.templates`.
 */
@Component({
  selector: 'mifos-r-templates',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './templates.html',
})
export class TemplatesComponent implements OnInit {
  private readonly api = inject(TemplatesApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly criteria = inject(SearchCriteriaService);

  templates: TemplateData[] | undefined;
  filterText = this.criteria.read('templates');

  ngOnInit(): void {
    quiet(this.api.getAll(), (data) => (this.templates = data));
  }

  onFilter(): void {
    this.criteria.write('templates', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewtemplate/' + id);
  }
}
