import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppUser, UsersApi } from './users.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/users/` (S3-R009). Port of views/administration/userslist.html + UserListController.js. */
@Component({
  selector: 'mifos-user-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './user-list.component.html',
})
export class UserListComponent implements OnInit {
  private readonly api = inject(UsersApi);
  private readonly nav = inject(NavigationService);
  users: AppUser[] = [];
  filterText = '';
  reverse = false;
  readonly UsersPerPage = 15;
  /** dir-paginate current page (1-based). */
  pager = { page: 1 };

  ngOnInit(): void {
    this.api.list().subscribe((data) => (this.users = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewuser/' + id);
  }

  /** The legacy filter-memory code is commented out in UserListController.js, so keyup calls nothing. */
  onFilter(): void {
    // intentionally empty (baseline parity)
  }
}
