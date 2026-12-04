import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Report, ReportForm, ReportParameter, ReportsApi } from './reports.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/editreport/:id` (S3-R036). Port of views/system/editreport.html + EditReportController.js. */
@Component({
  selector: 'mifos-report-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './report-edit.component.html',
})
export class ReportEditComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  formData: ReportForm = {};
  reportdetail: Report = {};
  disableFields = false;
  allowedParameterId: number | string | undefined;
  /** The legacy controller sends this (never set) as the parameters of a core report. */
  temp: ReportParameter[] | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id, true).subscribe((data) => {
      const detail: Report = data ?? {};
      this.reportdetail = detail;
      detail.reportParameters = detail.reportParameters || [];
      this.formData.useReport = detail.useReport;
      this.formData.reportType = detail.reportType;
      this.disableFields = detail.coreReport == true;
    });
  }

  parameterSelected(allowedParameterId: number | string | undefined): void {
    for (const p of this.reportdetail?.allowedParameters ?? []) {
      if (p.id == allowedParameterId) {
        this.reportdetail.reportParameters?.push({ parameterId: allowedParameterId, id: '', parameterName: p.parameterName });
      }
    }
    this.allowedParameterId = '';
  }

  deleteParameter(index: number): void {
    this.reportdetail?.reportParameters?.splice(index, 1);
  }

  submit(): void {
    const d = this.reportdetail;
    if (d.coreReport === true) {
      this.formData.reportParameters = this.temp;
      this.formData.useReport = d.useReport;
    } else {
      this.temp = structuredClone(d.reportParameters ?? []);
      d.reportParameters = this.temp;
      for (const t of this.temp) {
        delete t.parameterName;
      }
      this.formData = {
        reportName: d.reportName,
        reportType: d.reportType,
        reportSubType: d.reportSubType,
        reportCategory: d.reportCategory,
        useReport: d.useReport,
        description: d.description,
        reportSql: d.reportSql,
        reportParameters: d.reportParameters,
      };
    }
    this.api.update(this.id, this.formData).subscribe((data) => this.nav.go('/system/viewreport/' + data.resourceId));
  }
}
