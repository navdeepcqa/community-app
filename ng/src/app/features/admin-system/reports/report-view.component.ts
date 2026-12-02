import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/system/viewreport/:id` (S3-R034). Port of views/system/viewreport.html + ViewReportController.js. */
@Component({
  selector: 'mifos-report-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './report-view.component.html',
})
export class ReportViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletenoncorereport');
  report: Any;
  noncoreReport: Any;

  ngOnInit(): void {
    this.resourceFactory.reportsResource.getReportDetails({ id: this.id }).subscribe((data: Any) => {
      this.report = data;
      this.noncoreReport = data.coreReport == true ? false : true;
    });
  }

  deletereport(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.reportsResource.delete({ id: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/reports');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
