import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, legacyCompare, quiet } from '../reports-common';
import { AdHocQueryApi, AdHocQueryForm, AdHocQueryTemplate } from './adhocquery.api';
import { CUSTOM_FREQUENCY } from './createadhocquery.component';

/**
 * `#/editadhocquery/:id` (S9-R022). Port of `views/adhocquery/editadhocquery.html` + EditAdHocQueryController:
 * GET /adhocquery/:id?template=true, PUT /adhocquery/:id, then `#/viewadhocquery/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-editadhocquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './editadhocquery.html',
})
export class EditadhocqueryComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(AdHocQueryApi);
  private readonly nav = inject(ReportsNavigation);

  readonly cmp = legacyCompare;
  formData: AdHocQueryForm = {};
  template: AdHocQueryTemplate = {};
  adHocId: number | undefined;
  customReportRunFrequencyFieldShow = false;

  ngOnInit(): void {
    quiet(this.api.get(this.id() ?? '', true), (data) => {
      this.formData = {
        ...this.formData,
        name: data.name,
        query: data.query,
        tableFields: data.tableFields,
        tableName: data.tableName,
        isActive: data.isActive,
        email: data.email,
        reportRunFrequency: data.reportRunFrequency as number | undefined,
        reportRunEvery: data.reportRunEvery,
      };
      this.adHocId = data.id;
      this.template.reportRunFrequencies = data.reportRunFrequencies;
      this.customReportRunFrequencyFieldShow = data.reportRunFrequency === CUSTOM_FREQUENCY;
    });
  }

  reportRunFrequencySelected(id: number | null | undefined): void {
    this.customReportRunFrequencyFieldShow = id === CUSTOM_FREQUENCY;
  }

  submit(): void {
    quiet(this.api.update(this.adHocId ?? '', this.formData), (data) => this.nav.go('/viewadhocquery/' + data.resourceId));
  }
}
