import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/creditreport/thitsaworkUploadCreditbureau/:clientId/:cbId` (S6-R037). Port of creditReportUpload_ThitsaWorks.html + CreditReportUploadThitsaWorksController.js. */
@Component({
  selector: 'mifos-credit-report-upload',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './cr-upload.component.html',
})
export class CreditReportUploadComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() clientId?: string;
  @Input() cbId?: string;
  formData: { file?: File } = {};
  displayName = '';
  clientLastName = '';
  groupid: number | undefined = undefined;

  ngOnInit(): void {
    this.api.clientsLimited<{ displayName?: string }>({ clientId: this.clientId }).subscribe((data) => (this.displayName = data.displayName ?? ''));
  }

  onFileSelect(files: FileList | null): void {
    this.formData.file = files?.[0];
  }

  upload(): void {
    // CreditBureauId 1 is assigned for THITSAWORKS
    this.api.upload('/creditBureauIntegration/addCreditReport?creditBureauId=1', { file: this.formData.file }).subscribe({ error: () => undefined });
  }
}
