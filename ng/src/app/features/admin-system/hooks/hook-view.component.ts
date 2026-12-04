import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { Hook, HooksApi } from './hooks.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/viewhook/:id` (S3-R029). Port of views/system/viewhook.html + ViewHookController.js. */
@Component({
  selector: 'mifos-hook-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './hook-view.component.html',
})
export class HookViewComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(HooksApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletehook');
  hook: Partial<Hook> = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => (this.hook = data));
  }

  deletehook(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.delete(this.id).subscribe(() => {
            ref.close('delete');
            this.nav.go('/hooks');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
