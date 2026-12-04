import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Report, ReportForm, ReportParameter, ReportsApi } from './reports.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/createreport` (S3-R035). Port of views/system/createreport.html + CreateReportController.js. */
@Component({
  selector: 'mifos-report-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './report-create.component.html',
})
export class ReportCreateComponent implements OnInit {
  private readonly api = inject(ReportsApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  formData: ReportForm = {};
  reportParameters: ReportParameter[] = [];
  flag = false;
  reportdetail: Report | undefined;
  allowedParameterId: number | string | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.reportdetail = data ?? {};
      this.formData.reportType = data?.allowedReportTypes?.[0];
    });
  }

  parameterSelected(allowedParameterId: number | string | undefined): void {
    this.flag = true;
    for (const p of this.reportdetail?.allowedParameters ?? []) {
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
    const parameters: ReportParameter[] = structuredClone(this.reportParameters);
    for (const p of parameters) {
      delete p.allowedParameterName;
    }
    this.formData.reportParameters = parameters;
    this.api.create(this.formData).subscribe((data) => this.nav.go('/system/viewreport/' + data.resourceId));
  }
}
