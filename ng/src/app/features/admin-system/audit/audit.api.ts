import { Injectable, inject } from '@angular/core';
import { Page } from '../../../shared/offset-pager';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

/** One audited command (`/audits/:id`, also the maker-checker inbox entries). */
export interface AuditEntry {
  id: number;
  actionName?: string;
  entityName?: string;
  resourceId?: number;
  maker?: string;
  madeOnDate?: string;
  checker?: string;
  checkedOnDate?: string;
  processingResult?: string;
  commandAsJson?: string;
  officeName?: string;
  groupLevelName?: string;
  groupName?: string;
  clientName?: string;
  loanAccountNo?: string;
  savingsAccountNo?: string;
}

export interface AppUserRef {
  id: number;
  username: string;
}

export interface AuditSearchTemplate {
  appUsers: AppUserRef[];
  actionNames: string[];
  entityNames: string[];
  processingResults: { id: number; processingResult: string }[];
}

/** Filters of the audit search (query parameters of `GET /audits`). */
export interface AuditSearch {
  offset: number;
  limit: number;
  paged: boolean;
  makerId?: number | string;
  makerDateTimeFrom?: string;
  makerDateTimeTo?: string;
  checkerDateTimeFrom?: string;
  checkerDateTimeTo?: string;
  processingResult?: number | string;
  actionName?: string;
  resourceId?: number | string;
  entityName?: string;
  checkerId?: number | string;
}

/** `/audits` and `/makercheckers` (legacy `auditResource`, `checkerInboxResource`). */
@Injectable({ providedIn: 'root' })
export class AuditApi {
  private readonly http = inject(ApiHttp);

  searchTemplate(): QuietObservable<AuditSearchTemplate> {
    return this.http.get<AuditSearchTemplate>(['audits', 'searchtemplate']);
  }

  search(params: AuditSearch): QuietObservable<Page<AuditEntry>> {
    return this.http.get<Page<AuditEntry>>(['audits'], { ...params });
  }

  get(id: string | number | undefined): QuietObservable<AuditEntry> {
    return this.http.get<AuditEntry>(['audits', id]);
  }

  /** `POST /makercheckers/:id?command=approve|reject`. */
  checkerAction(id: string | number | undefined, command: string | undefined): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['makercheckers', id], {}, { command });
  }

  deleteChecker(id: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['makercheckers', id]);
  }
}

/** The command JSON of an audit entry as name/value rows (audit view, checker inbox view). */
export function commandRows(commandAsJson: string | undefined): { name: string; property: unknown }[] {
  const obj = JSON.parse(commandAsJson as string) as Record<string, unknown> | null;
  return Object.keys(obj ?? {}).map((key) => ({ name: key, property: obj![key] }));
}
