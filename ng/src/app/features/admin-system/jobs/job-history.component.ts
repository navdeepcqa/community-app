import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { JobRun, JobsApi } from './jobs.api';
import { OffsetPager } from '../../../shared/offset-pager';
import { TemplateDialogRef, TemplateDialogService } from '../../../shared/template-dialog.service';

interface ErrorDialog {
  error: string | undefined;
  cancel(): void;
}

/** Route `#/viewhistory/:id` (S3-R025). Port of views/system/viewschedulerjobhistory.html + ViewSchedulerJobHistoryController.js. */
@Component({
  selector: 'mifos-job-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './job-history.component.html',
})
export class JobHistoryComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(JobsApi);
  private readonly modal = inject(TemplateDialogService);
  private readonly errorTpl = viewChild.required<TemplateRef<{ $implicit: ErrorDialog }>>('tpl_errorlog');
  filterText: string | undefined;
  /** Pages of 14 runs. */
  jobhistory!: OffsetPager<JobRun>;

  ngOnInit(): void {
    this.jobhistory = new OffsetPager((offset, limit) => this.api.history(this.id, offset, limit), 14);
  }

  errorLog(history: JobRun): void {
    const ref: TemplateDialogRef = this.modal.open(this.errorTpl(), {
      $implicit: { error: history.jobRunErrorLog, cancel: () => ref.dismiss('close') },
    });
  }
}
