import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/users/` (S3-R009). Port of views/administration/userslist.html + UserListController.js. */
@Component({
  selector: 'mifos-user-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './user-list.component.html',
})
export class UserListComponent extends LegacyScreen implements OnInit {
  users: Any[] = [];
  filterText: Any;
  reverse: Any;
  readonly UsersPerPage = 15;

  ngOnInit(): void {
    this.resourceFactory.userListResource.getAllUsers().subscribe((data: Any) => (this.users = data));
  }

  routeTo(id: number): void {
    this.location.path('/viewuser/' + id);
  }

  /** The legacy filter-memory code is commented out in UserListController.js, so keyup calls nothing. */
  onFilter(): void {
    // intentionally empty (baseline parity)
  }
}
