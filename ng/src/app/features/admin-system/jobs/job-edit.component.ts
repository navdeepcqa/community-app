import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Job, JobForm, JobsApi } from './jobs.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/editschedulerjob/:id` (S3-R024). Port of views/system/editschedulerjob.html + EditSchedulerJobController.js. */
@Component({
  selector: 'mifos-job-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './job-edit.component.html',
})
export class JobEditComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(JobsApi);
  private readonly nav = inject(NavigationService);
  job: Job | undefined;
  formData: JobForm = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      this.job = data;
      this.formData = { displayName: data.displayName, cronExpression: data.cronExpression, active: data.active };
    });
  }

  cancel(): void {
    this.nav.go('/viewschedulerjob/' + this.id);
  }

  submit(): void {
    this.api.update(this.id, this.formData).subscribe((data) => this.nav.go('/viewschedulerjob/' + data.resourceId));
  }
}
