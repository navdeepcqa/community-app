import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewhook/:id` (S3-R029). Port of views/system/viewhook.html + ViewHookController.js. */
@Component({
  selector: 'mifos-hook-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './hook-view.component.html',
})
export class HookViewComponent extends LegacyScreen implements OnInit {
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletehook');
  hook: Any = [];
  formData: Any = {};

  ngOnInit(): void {
    this.resourceFactory.hookResources.get({ hookId: this.id }).subscribe((data: Any) => (this.hook = data));
  }

  deletehook(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.hookResources.delete({ hookId: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/hooks');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
