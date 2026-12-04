import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Job, JobsApi } from './jobs.api';

/** Route `#/viewschedulerjob/:id` (S3-R023). Port of views/system/viewschedulerjob.html + ViewSchedulerJobController.js. */
@Component({
  selector: 'mifos-job-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './job-view.component.html',
})
export class JobViewComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(JobsApi);
  job: Job | undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => (this.job = data));
  }
}
