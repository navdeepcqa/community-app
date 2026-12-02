import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/jobs` (S3-R022). Port of views/system/schedulerjobs.html + SchedulerJobsController.js. */
@Component({
  selector: 'mifos-job-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './job-list.component.html',
})
export class JobListComponent extends LegacyScreen implements OnInit {
  private readonly modal = inject(LegacyModalService);
  private readonly errorTpl = viewChild.required<TemplateRef<Any>>('tpl_errorlog');
  private jobIdArray: Any[] = [];
  activeall = false;
  jobs: Any;
  schedulerstatus: Any;
  sentForExecution: Any[] | undefined;
  reverse: Any;
  id: Any;

  ngOnInit(): void {
    this.resourceFactory.jobsResource.get().subscribe((data: Any) => (this.jobs = data));
    this.resourceFactory.schedulerResource.get().subscribe((data: Any) => {
      this.schedulerstatus = data.active === true ? 'Active' : 'Standby';
    });
  }

  selectAll(selectAll: boolean): void {
    if (selectAll === true) {
      for (const job of this.jobs) {
        this.jobIdArray.push(job.jobId);
        job.checkbox = true;
      }
    } else {
      for (const job of this.jobs) {
        this.jobIdArray = this.jobIdArray.filter((id) => id !== job.jobId);
        job.checkbox = false;
      }
    }
    this.jobIdArray = [...new Set(this.jobIdArray)];
  }

  errorLog(id: Any): void {
    this.id = id;
    let index: Any;
    for (const i in this.jobs) {
      if (this.jobs[i].jobId === id) index = i;
    }
    const ref = this.modal.open(this.errorTpl(), {
      $implicit: { error: this.jobs[index].lastRunHistory.jobRunErrorLog, cancel: () => ref.dismiss('close') },
    });
  }

  routeTo(id: Any): void {
    this.location.path('/viewschedulerjob/' + id);
  }

  runJobSelected(jobId: Any, checkbox: boolean): void {
    for (const job of this.jobs) {
      if (job.jobId === jobId) {
        if (checkbox === true) {
          job.checkbox = true;
          this.jobIdArray.push(jobId);
        } else {
          job.checkbox = false;
          this.jobIdArray = this.jobIdArray.filter((id) => id !== job.jobId);
        }
        break;
      }
    }
    if (this.jobIdArray.length === 0) {
      this.activeall = false;
    }
    this.jobIdArray = [...new Set(this.jobIdArray)];
  }

  runSelectedJobs(): void {
    this.sentForExecution = [];
    for (const id of this.jobIdArray) {
      for (const job of this.jobs) {
        if (job.jobId === id) this.sentForExecution.push(job.displayName);
      }
    }
    for (const id of this.jobIdArray) {
      this.resourceFactory.jobsResource.save({ jobId: id, command: 'executeJob' }, {}).subscribe();
    }
  }

  suspendJobs(): void {
    this.resourceFactory.schedulerResource.save({ command: 'stop' }, {}).subscribe(() => this.bridge.reloadRoute());
  }

  activeJobs(): void {
    this.resourceFactory.schedulerResource.save({ command: 'start' }, {}).subscribe(() => this.bridge.reloadRoute());
  }

  refresh(): void {
    this.bridge.reloadRoute();
  }
}
