import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface ReportParameter {
  id?: number | string;
  parameterId?: number | string;
  parameterName?: string;
  reportParameterName?: string;
  /** Screen state (create form): the parameter's display name, removed before sending. */
  allowedParameterName?: string;
}

export interface AllowedParameter {
  id: number;
  parameterName: string;
}

export interface Report {
  id?: number;
  reportName?: string;
  reportType?: string;
  reportSubType?: string;
  reportCategory?: string;
  description?: string;
  reportSql?: string;
  coreReport?: boolean;
  useReport?: boolean;
  reportParameters?: ReportParameter[];
  allowedReportTypes?: string[];
  allowedReportSubTypes?: string[];
  allowedParameters?: AllowedParameter[];
}

export interface ReportForm {
  reportName?: string;
  reportType?: string;
  reportSubType?: string;
  reportCategory?: string;
  useReport?: boolean;
  description?: string;
  reportSql?: string;
  reportParameters?: ReportParameter[];
}

/** `/reports` (legacy `reportsResource`). */
@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Report[]> {
    return this.http.get<Report[]>(['reports']);
  }

  get(id: string | number | undefined, template = false): QuietObservable<Report> {
    return this.http.get<Report>(['reports', id], template ? { template: 'true' } : null);
  }

  /** `GET /reports/template`. */
  template(): QuietObservable<Report> {
    return this.http.get<Report>(['reports', 'template']);
  }

  create(body: ReportForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['reports'], body);
  }

  update(id: string | number | undefined, body: ReportForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['reports', id], body);
  }

  delete(id: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['reports', id]);
  }
}
