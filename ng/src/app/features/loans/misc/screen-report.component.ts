import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { API_VERSION_PATH } from '../../../core/api-config';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/loanscreenreport/:loanId` (S6-R015). Port of loanscreenreport.html + LoanScreenReportController.js. */
@Component({
  selector: 'mifos-loan-screen-report',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './screen-report.component.html',
})
export class LoanScreenReportComponent extends LegacyScreen implements OnInit {
  @Input() loanId?: string;
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  loanTemplateData: Any;
  selectedTemplate: Any;
  template: SafeHtml | undefined;
  private rawTemplate = '';

  get accountId(): string | undefined {
    return this.loanId;
  }

  ngOnInit(): void {
    this.resourceFactory.templateResource.get({ entityId: 1, typeId: 0 }).subscribe((data: Any) => (this.loanTemplateData = data));
  }

  print(_template?: Any): void {
    const templateWindow = window.open('', 'Screen Report', 'height=400,width=600');
    if (!templateWindow) {
      return;
    }
    templateWindow.document.write('<html><head>');
    templateWindow.document.write('</head><body>');
    templateWindow.document.write(this.rawTemplate);
    templateWindow.document.write('</body></html>');
    templateWindow.print();
    templateWindow.close();
  }

  getLoanTemplate(templateId: Any): void {
    this.selectedTemplate = templateId;
    this.http
      .post(`${API_VERSION_PATH}/templates/${templateId}?loanId=${this.loanId}`, {}, { responseType: 'text' })
      .subscribe({
        next: (html) => {
          this.rawTemplate = html;
          // $sce.trustAsHtml: the server-rendered template is shown as-is
          this.template = this.sanitizer.bypassSecurityTrustHtml(html);
        },
        error: () => undefined,
      });
  }
}
