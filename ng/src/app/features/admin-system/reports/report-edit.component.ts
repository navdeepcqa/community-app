import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/editreport/:id` (S3-R036). Port of views/system/editreport.html + EditReportController.js. */
@Component({
  selector: 'mifos-report-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './report-edit.component.html',
})
export class ReportEditComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  createreportrform: Any;
  @Input() id?: string;
  formData: Any = {};
  reportdetail: Any;
  disableFields: Any;
  allowedParameterId: Any;
  temp: Any;

  ngOnInit(): void {
    this.resourceFactory.reportsResource.getReportDetails({ id: this.id, template: 'true' }).subscribe((data: Any) => {
      this.reportdetail = data;
      this.reportdetail.reportParameters = data.reportParameters || [];
      this.formData.useReport = data.useReport;
      this.formData.reportType = data.reportType;
      this.disableFields = this.reportdetail.coreReport == true;
    });
  }

  parameterSelected(allowedParameterId: Any): void {
    for (const p of this.reportdetail.allowedParameters) {
      if (p.id == allowedParameterId) {
        this.reportdetail.reportParameters.push({ parameterId: allowedParameterId, id: '', parameterName: p.parameterName });
      }
    }
    this.allowedParameterId = '';
  }

  deleteParameter(index: number): void {
    this.reportdetail.reportParameters.splice(index, 1);
  }

  submit(): void {
    if (this.reportdetail.coreReport === true) {
      this.formData.reportParameters = this.temp;
      this.formData.useReport = this.reportdetail.useReport;
    } else {
      this.temp = deepCopy(this.reportdetail.reportParameters);
      this.reportdetail.reportParameters = this.temp;
      for (const t of this.temp) {
        delete t.parameterName;
      }
      const d = this.reportdetail;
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
    this.resourceFactory.reportsResource.update({ id: this.id }, this.formData).subscribe((data: Any) => {
      this.location.path('/system/viewreport/' + data.resourceId);
    });
  }
}

/** The legacy `deepCopy` (arrays and plain objects, recursively). */
function deepCopy(obj: Any): Any {
  if (Array.isArray(obj)) {
    return obj.map((x) => deepCopy(x));
  }
  if (obj && typeof obj === 'object') {
    const out: Any = {};
    for (const k in obj) out[k] = deepCopy(obj[k]);
    return out;
  }
  return obj;
}
