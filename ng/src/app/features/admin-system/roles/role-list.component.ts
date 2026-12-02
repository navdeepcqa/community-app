import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/admin/roles` (S3-R002). Port of views/administration/roles.html + RoleController.js. */
@Component({
  selector: 'mifos-role-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './role-list.component.html',
})
export class RoleListComponent extends LegacyScreen implements OnInit {
  roles: Any[] = [];
  filterText = '';
  reverse: Any;
  readonly RolesPerPage = 15;

  ngOnInit(): void {
    this.resourceFactory.roleResource.getAllRoles({}).subscribe((data: Any) => (this.roles = data));
    if (!this.searchCriteria['rolesFilterText']) {
      this.searchCriteria['rolesFilterText'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['rolesFilterText'] || '';
    this.autofocus();
  }

  routeTo(id: number): void {
    this.location.path('/admin/viewrole/' + id);
  }

  isRoleEnable(value: Any): Any {
    return value;
  }

  onFilter(): void {
    this.searchCriteria['rolesFilterText'] = this.filterText;
    this.saveSC();
  }
}
