import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';
import { legacyParams } from '../reports-common';

/** A row of `GET /runreports/FullReportList` / `reportCategoryList` (genericResultSet=false). */
export interface ReportListEntry {
  report_id: number;
  report_name: string;
  report_type?: string;
  report_subtype?: string;
  report_category?: string;
  /** The translated name (set by the list's filter box). */
  report_locale_name?: string;
}

export interface ColumnHeader {
  columnName: string;
  columnType?: string;
}

/** A generic result set (`GET /runreports/:name`): each data row is `{row: [...]}`. */
export interface ResultSet {
  columnHeaders?: ColumnHeader[];
  data?: { row: unknown[] }[];
}

export interface PentahoParameter {
  parameterName: string;
  reportParameterName: string;
}

export interface MixTaxonomy {
  id: number;
  name?: string;
  dimension?: string;
  description?: string;
  type?: number;
  mapping?: string;
}

export interface GlAccountLite {
  glCode: string;
  name: string;
}

/**
 * `runReportsResource` (`/runreports/:reportSource`), `reportsResource` (`/reports/:id`), the XBRL resources
 * (`/mixtaxonomy`, `/mixmapping`, `/mixreport`) and the GL accounts for the XBRL mapping.
 */
@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH;

  /** `runReportsResource.get` (a report list) / `.getReport` (a result set): `params.reportSource` is the path. */
  runReport<T = ResultSet>(params: Record<string, unknown>): Observable<T> {
    const { reportSource, ...query } = params;
    const source = reportSource === undefined || reportSource === null || reportSource === '' ? '' : '/' + encodeURIComponent(String(reportSource));
    return this.http.get<T>(`${this.base}/runreports${source}`, { params: legacyParams(query) });
  }

  reportList(params: Record<string, unknown>): Observable<ReportListEntry[]> {
    return this.runReport<ReportListEntry[]>(params);
  }

  /** `reportsResource.get({id, fields: 'reportParameters'})` */
  reportParameters(id: string | number | null): Observable<{ reportParameters?: PentahoParameter[] } | null> {
    const path = id === null || id === undefined || id === '' ? '' : '/' + encodeURIComponent(String(id));
    return this.http.get<{ reportParameters?: PentahoParameter[] }>(`${this.base}/reports${path}`, { params: { fields: 'reportParameters' } });
  }

  /** The Pentaho output (any content type), from the URL the screen builds with its own encoding. */
  pentaho(relativeUrl: string): Observable<HttpResponse<ArrayBuffer>> {
    return this.http.get(this.base + relativeUrl, { responseType: 'arraybuffer', observe: 'response' });
  }

  mixTaxonomy(): Observable<MixTaxonomy[]> {
    return this.http.get<MixTaxonomy[]>(`${this.base}/mixtaxonomy`);
  }

  mixMapping(): Observable<{ config?: string }> {
    return this.http.get<{ config?: string }>(`${this.base}/mixmapping`);
  }

  /** `xbrlMixMappingResource.update({}, JSON.stringify(body))`: the body is sent as the JSON string itself. */
  saveMixMapping(serialized: string): Observable<unknown> {
    return this.http.put(`${this.base}/mixmapping`, serialized);
  }

  /** The XBRL instance document (XML text). */
  mixReport(startDate: string, endDate: string): Observable<string> {
    return this.http.get(`${this.base}/mixreport?startDate=${startDate}&endDate=${endDate}`, { responseType: 'text' });
  }

  glAccounts(): Observable<GlAccountLite[]> {
    return this.http.get<GlAccountLite[]>(`${this.base}/glaccounts`);
  }
}

/** The generated XBRL document, handed from `#/xbrl` to `#/xbrlreport` (was `$rootScope.xmlData`). */
@Injectable({ providedIn: 'root' })
export class XbrlReportState {
  xmlData: Document | undefined;
}
