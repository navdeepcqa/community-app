import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { currentApiConfig } from '../../../core/api-config';
import { LocalStorageService } from '../../../core/local-storage.service';
import { LocaleService } from '../../../core/locale.service';
import { REPORT_IMPORTS } from '../reports-ui';
import { LegacyDates, legacyCompare, quiet } from '../reports-common';
import { ColumnHeader, PentahoParameter, ReportsApi, ResultSet } from './reports.api';

/** A report parameter (a row of `FullParameterList`). */
export interface ReportParam {
  name: string;
  variable: string;
  label: string;
  displayType: string;
  formatType?: string;
  defaultVal?: string;
  selectOne?: string;
  selectAll?: string;
  parentParameterName?: string | null;
  /** The request parameter / form field: `R_<variable>`. */
  inputName: string;
  selectOptions?: { id: unknown; name: unknown }[];
}

/** A client-side validation message, shown by `<mifos-api-validate [details]>`. */
export interface ReportError {
  field: string;
  code: string;
  args: { params: { value: unknown }[] };
}

export function paramFromRow(row: unknown[]): ReportParam {
  return {
    name: row[0] as string,
    variable: row[1] as string,
    label: row[2] as string,
    displayType: row[3] as string,
    formatType: row[4] as string,
    defaultVal: row[5] as string,
    selectOne: row[6] as string,
    selectAll: row[7] as string,
    parentParameterName: row[8] as string | null,
    inputName: 'R_' + row[1],
  };
}

/** `yyyy-mm-dd` (also `/` or `.`) that is a real calendar date. Returns true when invalid. */
export function invalidDate(checkDate: string): boolean {
  const dateformat = /^\d{4}(-|\/|\.)\d{1,2}\1\d{1,2}$/;
  if (!dateformat.test(checkDate)) {
    return true;
  }
  const dyear = Number(checkDate.substring(0, 4));
  const dmonth = Number(checkDate.substring(5, 7)) - 1;
  const dday = Number(checkDate.substring(8));
  const d = new Date(dyear, dmonth, dday);
  return !(dday == d.getDate() && dmonth == d.getMonth() && dyear == d.getFullYear());
}

function error(field: string, code: string, value: unknown): ReportError {
  return { field, code, args: { params: [{ value }] } };
}

/**
 * `#/run_report/:name?reportId=&type=` (S9-R009). Port of `views/reports/run_reports.html` + RunReportsController:
 * the report's parameters (selects with dependent selects, dates, text), client-side checks, then by report type a
 * table with CSV export (Table/SMS), the Pentaho output in an iframe, or a pie/bar chart.
 */
@Component({
  selector: 'mifos-r-run-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './run-reports.html',
})
export class RunReportsComponent implements OnInit {
  readonly name = input<string | null>(null);
  readonly type = input<string | null>(null);
  readonly reportId = input<string | null>(null);
  private readonly api = inject(ReportsApi);
  private readonly dates = inject(LegacyDates);
  private readonly locale = inject(LocaleService);
  private readonly storage = inject(LocalStorageService);

  readonly cmp = legacyCompare;
  isCollapsed = false;
  hideTable = true;
  hidePentahoReport = true;
  hideChart = true;
  formData: Record<string, unknown> = {};
  reportParams: ReportParam[] = [];
  reportDateParams: ReportParam[] = [];
  reqFields: ReportParam[] = [];
  reportTextParams: ReportParam[] = [];
  reportData: { columnHeaders?: ColumnHeader[]; data?: { row: unknown[] }[] } = { columnHeaders: [], data: [] };
  baseURL = '';
  csvData: unknown[] = [];
  /** The CSV header row; like the controller, headers of earlier runs stay in it. */
  private row: unknown[] = [];
  reportName: string | null = null;
  reportType: string | null = null;
  pentahoReportParameters: PentahoParameter[] = [];
  chartType = 'pie';
  chartData: { key: unknown; values: unknown }[] = [];
  barData: { key: string; values: unknown[][] }[] = [];
  decimalsChoice: string | undefined;
  /** `undefined` until the first parameter request: the API errors show until then (see the template). */
  errorDetails: ReportError[] | undefined;

  /** The pie's label and value accessors (nvd3 `x="xFunction()" y="yFunction()"`). */
  readonly pieX = (d: { key: unknown }) => d.key;
  readonly pieY = (d: { values: unknown }) => d.values;

  ngOnInit(): void {
    this.reportName = this.name();
    this.reportType = this.type();
    if (this.reportType == 'Pentaho') {
      this.formData['outputType'] = 'HTML';
    }
    quiet(
      this.api.runReport({ reportSource: 'FullParameterList', parameterType: true, R_reportListing: "'" + this.name() + "'" }),
      (data) => {
        for (const d of data.data ?? []) {
          const temp = paramFromRow(d.row);
          this.reqFields.push(temp);
          if (temp.displayType == 'select' && temp.parentParameterName == null) {
            this.initializeParams(temp, {});
          } else if (temp.displayType == 'date') {
            this.reportDateParams.push(temp);
          } else if (temp.displayType == 'text') {
            this.reportTextParams.push(temp);
          }
        }
      },
    );
    if (this.reportType == 'Pentaho') {
      quiet(this.api.reportParameters(this.reportId()), (data) => (this.pentahoReportParameters = data?.reportParameters || []));
    }
  }

  private initializeParams(paramData: ReportParam, params: Record<string, unknown>): void {
    this.errorDetails = [];
    params['reportSource'] = paramData.name;
    params['parameterType'] = true;
    quiet(this.api.runReport(params), (data) => {
      const selectData: { id: unknown; name: unknown }[] = (data.data ?? []).map((d) => ({ id: d.row[0], name: d.row[1] }));
      let existing = false;
      for (const p of this.reportParams) {
        if (p.name == paramData.name) {
          p.selectOptions = selectData;
          existing = true;
        }
      }
      if (!existing) {
        if (paramData.selectAll == 'Y') {
          selectData.push({ id: '-1', name: 'All' });
        }
        paramData.selectOptions = selectData;
        this.reportParams.push(paramData);
      }
    });
  }

  getDependencies(paramData: ReportParam): void {
    for (const temp of this.reqFields) {
      if (temp.parentParameterName == paramData.name) {
        if (temp.displayType == 'select') {
          const parentValue = this.formData[paramData.inputName];
          if (parentValue != undefined) {
            this.initializeParams(temp, { [paramData.inputName]: String(parentValue) });
          }
        } else if (temp.displayType == 'date') {
          this.reportDateParams.push(temp);
        }
      }
    }
  }

  checkStatus(): boolean {
    return !!this.isCollapsed;
  }

  setTypePie(): void {
    if (this.chartType == 'bar') this.chartType = 'pie';
  }

  setTypeBar(): void {
    if (this.chartType == 'pie') this.chartType = 'bar';
  }

  isDecimal(index: number): boolean {
    const headers = this.reportData.columnHeaders;
    return !!headers && headers.length > 0 && headers[index]?.columnType == 'DECIMAL';
  }

  /** Row click: toggles the row highlight (`selected-row` / `text-pointer`). */
  highlight(id: number): void {
    const el = document.getElementById(String(id));
    if (el) {
      el.className = el.className == 'selected-row' ? 'text-pointer' : 'selected-row';
    }
  }

  private markInvalid(inputName: string): void {
    document.getElementById(inputName)?.classList.add('validationerror');
  }

  private parameterValidationErrors(): ReportError[] {
    const errors: ReportError[] = [];
    let tmpStartDate: unknown = '';
    let tmpEndDate: unknown = '';
    let last: ReportParam | undefined;
    for (const p of this.reqFields) {
      last = p;
      const value = this.formData[p.inputName] as string | number | undefined;
      switch (p.displayType) {
        case 'select':
        case 'text':
          if (value == undefined || value == 0) {
            this.markInvalid(p.inputName);
            errors.push(error(p.inputName, 'error.message.report.parameter.required', p.label));
          }
          break;
        case 'date':
          if (value == undefined || !((value as string) > '')) {
            this.markInvalid(p.inputName);
            errors.push(error(p.inputName, 'error.message.report.parameter.required', p.label));
          }
          if (value && invalidDate(value as string) == true) {
            this.markInvalid(p.inputName);
            errors.push(error(p.inputName, 'error.message.report.invalid.value.for.parameter', p.label));
          }
          if (p.variable == 'startDate') tmpStartDate = value;
          if (p.variable == 'endDate') tmpEndDate = value;
          break;
        default:
          errors.push(error(p.inputName, 'error.message.report.parameter.invalid', p.label));
      }
    }
    if ((tmpStartDate as string) > '' && (tmpEndDate as string) > '' && (tmpStartDate as string) > (tmpEndDate as string)) {
      errors.push(error(last?.inputName as string, 'error.message.report.incorrect.values.for.date.fields', last?.label));
    }
    return errors;
  }

  /** The Pentaho query part: `R_<reportParameterName>=<value>` for each parameter the report declares. */
  private buildReportParams(): string {
    const parts: string[] = [];
    for (const reqField of this.reqFields) {
      for (const p of this.pentahoReportParameters) {
        if (reqField.name == p.parameterName) {
          parts.push(encodeURIComponent('R_' + p.reportParameterName) + '=' + encodeURIComponent(String(this.formData[reqField.inputName])));
        }
      }
    }
    return parts.join('&');
  }

  runReport(): void {
    this.errorDetails = [];
    document.querySelectorAll('input, select, textarea, button').forEach((el) => el.classList.remove('validationerror'));
    for (const p of this.reportDateParams) {
      if (this.formData[p.inputName]) {
        this.formData[p.inputName] = this.dates.format(this.formData[p.inputName], 'yyyy-MM-dd');
      }
    }
    this.errorDetails = this.parameterValidationErrors();
    if (this.errorDetails.length != 0) {
      return;
    }
    this.isCollapsed = true;
    switch (this.reportType) {
      case 'Table':
      case 'SMS':
        this.hideTable = false;
        this.hidePentahoReport = true;
        this.hideChart = true;
        this.formData['reportSource'] = this.reportName;
        quiet(this.api.runReport(this.formData), (data: ResultSet) => {
          this.csvData = [];
          this.reportData.columnHeaders = data.columnHeaders;
          this.reportData.data = data.data;
          for (const h of data.columnHeaders ?? []) {
            this.row.push(h.columnName);
          }
          this.csvData.push(this.row);
          for (const d of data.data ?? []) {
            this.csvData.push(d.row);
          }
        });
        break;
      case 'Pentaho': {
        this.hideTable = true;
        this.hidePentahoReport = false;
        this.hideChart = true;
        let url =
          '/runreports/' + encodeURIComponent(this.reportName ?? '') +
          '?output-type=' + encodeURIComponent(String(this.formData['outputType'])) +
          '&tenantIdentifier=' + currentApiConfig().tenantId +
          '&locale=' + this.storage.languageCode() +
          '&dateFormat=' + this.locale.df;
        const inQuery = this.buildReportParams();
        if (inQuery > '') url += '&' + inQuery;
        this.api.pentaho(url).subscribe({
          next: (response) => {
            const file = new Blob([response.body as ArrayBuffer], { type: response.headers.get('Content-Type') ?? '' });
            this.baseURL = URL.createObjectURL(file);
          },
          error: (e) => {
            console.error(`Error loading ${this.reportType} report`);
            console.error(e);
          },
        });
        break;
      }
      case 'Chart':
        this.hideTable = true;
        this.hidePentahoReport = true;
        this.hideChart = false;
        this.formData['reportSource'] = this.reportName;
        quiet(this.api.runReport(this.formData), (data: ResultSet) => {
          this.reportData.columnHeaders = data.columnHeaders;
          this.reportData.data = data.data;
          const rows = data.data ?? [];
          this.chartData = rows.map((d) => ({ key: d.row[0], values: d.row[1] }));
          this.barData = [{ key: 'summary', values: rows.map((d) => [d.row[0], d.row[1]]) }];
        });
        break;
      default:
        this.errorDetails.push(error(this.reportType as string, 'error.message.report.type.is.invalid', this.reportType));
    }
  }
}
