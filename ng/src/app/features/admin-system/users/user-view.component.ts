import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, Input, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/viewuser/:id` (S3-R011). Port of views/administration/viewuser.html + ViewUserController.js. */
@Component({
  selector: 'mifos-user-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './user-view.component.html',
})
export class UserViewComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly passwordTpl = viewChild.required<TemplateRef<Any>>('tpl_password');
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deleteuser');

  user: Any = [];
  formData: Any = {};

  ngOnInit(): void {
    this.resourceFactory.userListResource.get({ userId: this.id }).subscribe((data: Any) => (this.user = data));
  }

  open(): void {
    const ref = this.modal.open(this.passwordTpl(), {
      $implicit: {
        save: () =>
          this.resourceFactory.userListResource.update({ userId: this.id }, this.formData).subscribe((data: Any) => {
            ref.close('activate');
            const main = this.mainScope();
            if (data.resourceId == main?.currentSession?.user?.userId) {
              main?.logout?.();
            } else {
              this.bridge.reloadRoute();
            }
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  deleteuser(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.userListResource.delete({ userId: this.id }, {}).subscribe(() => {
            ref.close('delete');
            this.location.path('/users');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
