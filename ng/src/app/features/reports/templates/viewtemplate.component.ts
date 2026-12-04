import { ChangeDetectionStrategy, Component, Injector, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportDialogs, ReportsNavigation, quiet } from '../reports-common';
import { TemplateData, TemplatesApi } from './templates.api';

/**
 * `#/viewtemplate/:id` (S9-R003). Port of `views/templates/viewtemplate.html` + ViewTemplateController: details with
 * the template text rendered as HTML, Edit link, Delete with confirmation (DELETE, then `#/templates`).
 */
@Component({
  selector: 'mifos-r-viewtemplate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './viewtemplate.html',
})
export class ViewtemplateComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(TemplatesApi);
  private readonly nav = inject(ReportsNavigation);
  private readonly dialogs = inject(ReportDialogs);
  private readonly injector = inject(Injector);
  private readonly deleteDialog = viewChild.required<TemplateRef<unknown>>('deleteDialog');

  template: TemplateData | undefined;
  templateText: string | undefined;

  ngOnInit(): void {
    quiet(this.api.get(this.id() ?? ''), (data) => {
      this.template = data;
      this.templateText = data.text;
    });
  }

  deleteTemplate(): void {
    this.dialogs.open(this.deleteDialog(), this.injector, (dialog) => ({
      delete: () =>
        quiet(this.api.delete(this.id() ?? ''), () => {
          dialog.close('delete');
          this.nav.go('/templates');
        }),
      cancel: () => dialog.dismiss('cancel'),
    }));
  }
}
