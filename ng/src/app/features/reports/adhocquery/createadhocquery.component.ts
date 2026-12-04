import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation, legacyCompare, quiet } from '../reports-common';
import { AdHocQueryApi, AdHocQueryForm, AdHocQueryTemplate } from './adhocquery.api';

/** Run frequency id that shows the "run every N days" field. */
export const CUSTOM_FREQUENCY = 5;

/**
 * `#/createadhocquery/` (S9-R020). Port of `views/adhocquery/createadhocquery.html` + CreateAdHocQueryController:
 * POST /adhocquery with the fields the user filled in, then `#/viewadhocquery/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-createadhocquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './createadhocquery.html',
})
export class CreateadhocqueryComponent implements OnInit {
  private readonly api = inject(AdHocQueryApi);
  private readonly nav = inject(ReportsNavigation);

  readonly cmp = legacyCompare;
  formData: AdHocQueryForm = {};
  template: AdHocQueryTemplate = {};
  customReportRunFrequencyFieldShow = false;

  ngOnInit(): void {
    quiet(this.api.template(), (data) => (this.template = data));
  }

  reportRunFrequencySelected(id: number | null | undefined): void {
    this.customReportRunFrequencyFieldShow = id === CUSTOM_FREQUENCY;
  }

  submit(): void {
    quiet(this.api.create(this.formData), (data) => this.nav.go('/viewadhocquery/' + data.resourceId));
  }
}
