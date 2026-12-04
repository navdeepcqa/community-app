import { ChangeDetectionStrategy, Component, Injector, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportDialogs, ReportsNavigation, quiet } from '../reports-common';
import { AdHocQuery, AdHocQueryApi } from './adhocquery.api';
import { CUSTOM_FREQUENCY } from './createadhocquery.component';

/**
 * `#/viewadhocquery/:id` (S9-R021). Port of `views/adhocquery/viewadhocquery.html` + ViewAdHocQueryController:
 * details (run frequency shown as its code), Edit link, Delete with the confirmation dialog (DELETE, then
 * `#/adhocquery`).
 */
@Component({
  selector: 'mifos-r-viewadhocquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './viewadhocquery.html',
})
export class ViewadhocqueryComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(AdHocQueryApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dialogs = inject(ReportDialogs);
  private readonly injector = inject(Injector);
  private readonly deleteDialog = viewChild.required<TemplateRef<unknown>>('deleteDialog');

  adhocquery: AdHocQuery | null = null;
  customReportRunFrequencyFieldShow = false;

  ngOnInit(): void {
    quiet(this.api.get(this.id() ?? ''), (data) => {
      this.customReportRunFrequencyFieldShow = data.reportRunFrequency === CUSTOM_FREQUENCY;
      const match = (data.reportRunFrequencies ?? []).find((f) => data.reportRunFrequency === f.id);
      if (match) {
        data.reportRunFrequency = match.code;
      }
      this.adhocquery = data;
    });
  }

  deleteadhocquery(): void {
    this.dialogs.open(this.deleteDialog(), this.injector, (dialog) => ({
      delete: () =>
        quiet(this.api.delete(this.id() ?? ''), () => {
          dialog.close('delete');
          this.nav.go('/adhocquery');
        }),
      cancel: () => dialog.dismiss('cancel'),
    }));
  }
}
