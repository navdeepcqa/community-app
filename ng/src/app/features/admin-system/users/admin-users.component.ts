import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { NavigationService } from '../../../core/navigation.service';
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
  private readonly nav = inject(NavigationService);
  users: AppUser[] = [];

  ngOnInit(): void {
    this.api.list('id,firstname,lastname,username,officeName').subscribe((data) => (this.users = data));
  }

  /** The original broadcast `OpenUserFormDialog`, which nothing handled; the create-user screen is opened instead. */
  newUserFormDialog(): void {
    this.nav.go('/createuser');
  }
}
