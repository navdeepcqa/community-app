import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Job, JobsApi } from './jobs.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogRef, TemplateDialogService } from '../../../shared/template-dialog.service';

interface ErrorDialog {
  error: string | undefined;
  cancel(): void;
}

/** Route `#/jobs` (S3-R022). Port of views/system/schedulerjobs.html + SchedulerJobsController.js. */
@Component({
  selector: 'mifos-job-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './job-list.component.html',
})
export class JobListComponent implements OnInit {
  private readonly api = inject(JobsApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly errorTpl = viewChild.required<TemplateRef<{ $implicit: ErrorDialog }>>('tpl_errorlog');
  private jobIdArray: number[] = [];
  activeall = false;
  jobs: Job[] = [];
  schedulerstatus: 'Active' | 'Standby' | undefined;
  /** Names of the jobs sent by "Run selected jobs" (shown in the confirmation). */
  sentForExecution: string[] | undefined;
  reverse = false;
  id: number | undefined;

  ngOnInit(): void {
    this.api.list().subscribe((data) => (this.jobs = data));
    this.api.scheduler().subscribe((data) => (this.schedulerstatus = data.active === true ? 'Active' : 'Standby'));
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

  errorLog(id: number): void {
    this.id = id;
    const job = [...this.jobs].reverse().find((j) => j.jobId === id);
    const ref: TemplateDialogRef = this.modal.open(this.errorTpl(), {
      $implicit: { error: job?.lastRunHistory?.jobRunErrorLog, cancel: () => ref.dismiss('close') },
    });
  }

  routeTo(id: number): void {
    this.nav.go('/viewschedulerjob/' + id);
  }

  runJobSelected(jobId: number, checkbox: boolean | undefined): void {
    const job = this.jobs.find((j) => j.jobId === jobId);
    if (job) {
      if (checkbox === true) {
        job.checkbox = true;
        this.jobIdArray.push(jobId);
      } else {
        job.checkbox = false;
        this.jobIdArray = this.jobIdArray.filter((id) => id !== job.jobId);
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
      this.api.run(id).subscribe();
    }
  }

  suspendJobs(): void {
    this.api.schedulerCommand('stop').subscribe(() => this.nav.reload());
  }

  activeJobs(): void {
    this.api.schedulerCommand('start').subscribe(() => this.nav.reload());
  }

  refresh(): void {
    this.nav.reload();
  }
}
