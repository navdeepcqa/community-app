import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Report, ReportsApi } from './reports.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/system/viewreport/:id` (S3-R034). Port of views/system/viewreport.html + ViewReportController.js. */
@Component({
  selector: 'mifos-report-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './report-view.component.html',
})
export class ReportViewComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletenoncorereport');
  report: Report | undefined;
  noncoreReport: boolean | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      // An empty response body arrives as null (the AngularJS resource gave an empty object): render the blank report.
      this.report = data ?? undefined;
      this.noncoreReport = data?.coreReport == true ? false : true;
    });
  }

  deletereport(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.delete(this.id).subscribe(() => {
            ref.close('delete');
            this.nav.go('/reports');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
