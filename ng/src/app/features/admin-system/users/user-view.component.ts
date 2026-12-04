import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { ShellState } from '../../../shell/shell-state.service';
import { AppUser, UserForm, UsersApi } from './users.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface PasswordDialog {
  save(): void;
  cancel(): void;
}

interface DeleteDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/viewuser/:id` (S3-R011). Port of views/administration/viewuser.html + ViewUserController.js. */
@Component({
  selector: 'mifos-user-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './user-view.component.html',
})
export class UserViewComponent implements OnInit {
  /** Route `:id`. */
  @Input() id?: string;
  private readonly api = inject(UsersApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly shell = inject(ShellState);
  private readonly passwordTpl = viewChild.required<TemplateRef<{ $implicit: PasswordDialog }>>('tpl_password');
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: DeleteDialog }>>('tpl_deleteuser');

  user: Partial<AppUser> = {};
  formData: Partial<UserForm> = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id).subscribe((data) => (this.user = data));
  }

  /** Change password: signing out when the signed-in user changed their own password. */
  open(): void {
    const ref = this.modal.open(this.passwordTpl(), {
      $implicit: {
        save: () =>
          this.api.update(this.id, this.formData).subscribe((data) => {
            ref.close('activate');
            if (data.resourceId == this.shell.currentSession?.user?.userId) {
              this.shell.logout();
            } else {
              this.nav.reload();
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
          this.api.delete(this.id).subscribe(() => {
            ref.close('delete');
            this.nav.go('/users');
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }
}
