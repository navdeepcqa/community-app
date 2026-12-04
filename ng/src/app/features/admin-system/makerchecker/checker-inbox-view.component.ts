import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AuditApi, AuditEntry, commandRows } from '../audit/audit.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

type ActionDialog = Record<string, () => void>;

/** Route `#/viewcheckerinbox/:id` (S3-R045). Port of views/system/viewcheckerinbox.html + ViewCheckerinboxController.js. */
@Component({
  selector: 'mifos-checker-inbox-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './checker-inbox-view.component.html',
})
export class CheckerInboxViewComponent implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly api = inject(AuditApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly approveTpl = viewChild.required<TemplateRef<{ $implicit: ActionDialog }>>('tpl_approve');
  private readonly rejectTpl = viewChild.required<TemplateRef<{ $implicit: ActionDialog }>>('tpl_reject');
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ActionDialog }>>('tpl_delete');

  details: Partial<AuditEntry> = {};
  commandAsJson: string | undefined;
  jsondata: { name: string; property: unknown }[] = [];
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => {
      this.details = data;
      this.commandAsJson = data.commandAsJson;
      this.jsondata = commandRows(this.commandAsJson);
    });
  }

  private act(tpl: TemplateRef<{ $implicit: ActionDialog }>, name: string, command?: string): void {
    const ref = this.modal.open(tpl, {
      $implicit: {
        [name]: () => {
          const call = name === 'delete' ? this.api.deleteChecker(this.id) : this.api.checkerAction(this.id, command);
          call.subscribe(() => {
            ref.close(name);
            this.nav.go('/checkeractionperformed');
          });
        },
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  checkerApprove(action: string): void {
    this.act(this.approveTpl(), 'approve', action);
  }

  checkerReject(action: string): void {
    this.act(this.rejectTpl(), 'reject', action);
  }

  checkerDelete(): void {
    this.act(this.deleteTpl(), 'delete');
  }
}
