import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editschedulerjob/:id` (S3-R024). Port of views/system/editschedulerjob.html + EditSchedulerJobController.js. */
@Component({
  selector: 'mifos-job-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './job-edit.component.html',
})
export class JobEditComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  job: Any;
  formData: Any = {};

  ngOnInit(): void {
    this.resourceFactory.jobsResource.getJobDetails({ jobId: this.id }).subscribe((data: Any) => {
      this.job = data;
      this.formData = { displayName: data.displayName, cronExpression: data.cronExpression, active: data.active };
    });
  }

  cancel(): void {
    this.location.path('/viewschedulerjob/' + this.id);
  }

  submit(): void {
    this.resourceFactory.jobsResource.update({ jobId: this.id }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewschedulerjob/' + data.resourceId);
    });
  }
}
