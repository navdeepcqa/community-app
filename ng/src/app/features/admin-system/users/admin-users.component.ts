import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/admin/users` (S3-R005). Port of views/administration/users.html + UserController.js. */
@Component({
  selector: 'mifos-admin-users',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './admin-users.component.html',
})
export class AdminUsersComponent extends LegacyScreen implements OnInit {
  users: Any[] = [];

  ngOnInit(): void {
    this.resourceFactory.userResource
      .getAllUsers({ fields: 'id,firstname,lastname,username,officeName' })
      .subscribe((data: Any) => (this.users = data));
  }

  /** `scope.$broadcast('OpenUserFormDialog')`: no listener exists in the legacy app either. */
  newUserFormDialog(): void {
    this.bridge.broadcast('OpenUserFormDialog', { title: 'New User' });
  }
}
