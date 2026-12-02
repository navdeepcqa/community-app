import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewschedulerjob/:id` (S3-R023). Port of views/system/viewschedulerjob.html + ViewSchedulerJobController.js. */
@Component({
  selector: 'mifos-job-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './job-view.component.html',
})
export class JobViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  job: Any;

  ngOnInit(): void {
    this.resourceFactory.jobsResource.getJobDetails({ jobId: this.id }).subscribe((data: Any) => (this.job = data));
  }
}
