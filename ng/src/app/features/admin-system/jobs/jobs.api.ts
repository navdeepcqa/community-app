import { Injectable, inject } from '@angular/core';
import { Page } from '../../../shared/offset-pager';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface JobRun {
  version?: number;
  jobRunStartTime?: string;
  jobRunEndTime?: string;
  status?: string;
  jobRunErrorMessage?: string;
  triggerType?: string;
  jobRunErrorLog?: string;
}

export interface Job {
  jobId: number;
  displayName: string;
  nextRunTime?: string;
  initializingError?: string;
  cronExpression?: string;
  active?: boolean;
  currentlyRunning?: boolean;
  lastRunHistory?: JobRun;
  /** Screen state: the row's "run" checkbox. */
  checkbox?: boolean;
}

export interface JobForm {
  displayName?: string;
  cronExpression?: string;
  active?: boolean;
}

/** `/jobs` and `/scheduler` (legacy `jobsResource`, `schedulerResource`). */
@Injectable({ providedIn: 'root' })
export class JobsApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Job[]> {
    return this.http.get<Job[]>(['jobs']);
  }

  get(jobId: string | number | undefined): QuietObservable<Job> {
    return this.http.get<Job>(['jobs', jobId]);
  }

  update(jobId: string | number | undefined, body: JobForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['jobs', jobId], body);
  }

  /** `POST /jobs/:id?command=executeJob`. */
  run(jobId: number): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['jobs', jobId], {}, { command: 'executeJob' });
  }

  history(jobId: string | number | undefined, offset: number, limit: number): QuietObservable<Page<JobRun>> {
    return this.http.get<Page<JobRun>>(['jobs', jobId, 'runhistory'], { offset, limit });
  }

  scheduler(): QuietObservable<{ active: boolean }> {
    return this.http.get<{ active: boolean }>(['scheduler']);
  }

  /** `POST /scheduler?command=start|stop`. */
  schedulerCommand(command: 'start' | 'stop'): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['scheduler'], {}, { command });
  }
}
