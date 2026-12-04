import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppUser, UsersApi } from './users.api';

/** Route `#/admin/users` (S3-R005). Port of views/administration/users.html + UserController.js. */
@Component({
  selector: 'mifos-admin-users',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './admin-users.component.html',
})
export class AdminUsersComponent implements OnInit {
  private readonly api = inject(UsersApi);
  users: AppUser[] = [];

  ngOnInit(): void {
    this.api.list('id,firstname,lastname,username,officeName').subscribe((data) => (this.users = data));
  }

  /** The legacy controller broadcast `OpenUserFormDialog`, which nothing listens to: clicking does nothing. */
  newUserFormDialog(): void {
    // intentionally empty (baseline parity)
  }
}
