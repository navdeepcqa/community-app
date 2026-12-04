import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LoansApi } from '../loans.api';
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
export class LoanScreenReportComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  @Input() loanId?: string;
  private readonly sanitizer = inject(DomSanitizer);
  loanTemplateData: { id: number; name?: string }[] | undefined;
  selectedTemplate: number | string | undefined;
  template: SafeHtml | undefined;
  private rawTemplate = '';

  get accountId(): string | undefined {
    return this.loanId;
  }

  ngOnInit(): void {
    this.api.templates<{ id: number; name?: string }[]>({ entityId: 1, typeId: 0 }).subscribe((data) => (this.loanTemplateData = data));
  }

  print(_template?: unknown): void {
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

  getLoanTemplate(templateId: number | string): void {
    this.selectedTemplate = templateId;
    this.api.renderTemplate(templateId, this.loanId)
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
