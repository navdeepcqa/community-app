import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/createreport` (S3-R035). Port of views/system/createreport.html + CreateReportController.js. */
@Component({
  selector: 'mifos-report-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './report-create.component.html',
})
export class ReportCreateComponent extends LegacyScreen implements OnInit {
  formData: Any = {};
  reportParameters: Any[] = [];
  flag = false;
  reportdetail: Any;
  allowedParameterId: Any;
  temp: Any;

  ngOnInit(): void {
    this.resourceFactory.reportsResource.getReportDetails({ resourceType: 'template' }).subscribe((data: Any) => {
      this.reportdetail = data;
      this.formData.reportType = data.allowedReportTypes[0];
    });
  }

  parameterSelected(allowedParameterId: Any): void {
    this.flag = true;
    for (const p of this.reportdetail.allowedParameters) {
      if (p.id == allowedParameterId) {
        this.reportParameters.push({ parameterId: allowedParameterId, id: '', allowedParameterName: p.parameterName });
      }
    }
    this.allowedParameterId = '';
  }

  deleteParameter(index: number): void {
    this.reportParameters.splice(index, 1);
  }

  submit(): void {
    this.temp = deepCopy(this.reportParameters);
    for (const t of this.temp) {
      delete t.allowedParameterName;
    }
    this.formData.reportParameters = this.temp;
    this.resourceFactory.reportsResource.save({}, this.formData).subscribe((data: Any) => {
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
