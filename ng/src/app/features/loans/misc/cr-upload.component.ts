import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';
import { legacyUpload } from '../upload';

/** Route `#/creditreport/thitsaworkUploadCreditbureau/:clientId/:cbId` (S6-R037). Port of creditReportUpload_ThitsaWorks.html + CreditReportUploadThitsaWorksController.js. */
@Component({
  selector: 'mifos-credit-report-upload',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './cr-upload.component.html',
})
export class CreditReportUploadComponent extends LegacyScreen implements OnInit {
  @Input() clientId?: string;
  @Input() cbId?: string;
  private readonly http = inject(HttpClient);
  formData: Any = {};
  displayName = '';
  clientLastName = '';
  groupid: Any = undefined;

  ngOnInit(): void {
    this.resourceFactory.clientResource.getAllClients({ clientId: this.clientId }).subscribe((data: Any) => (this.displayName = data.displayName));
  }

  onFileSelect(files: FileList | null): void {
    this.formData.file = files?.[0];
  }

  upload(): void {
    // CreditBureauId 1 is assigned for THITSAWORKS
    legacyUpload(this.http, '/creditBureauIntegration/addCreditReport?creditBureauId=1', { file: this.formData.file }).subscribe({ error: () => undefined });
  }
}
