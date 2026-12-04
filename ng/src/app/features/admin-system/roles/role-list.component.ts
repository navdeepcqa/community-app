import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppNav } from '../support/app-nav';
import { autofocus, injectFilterMemory } from '../support/shell-context';
import { Role, RolesApi } from './roles.api';

/** Route `#/admin/roles` (S3-R002). Port of views/administration/roles.html + RoleController.js. */
@Component({
  selector: 'mifos-role-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './role-list.component.html',
})
export class RoleListComponent implements OnInit {
  private readonly api = inject(RolesApi);
  private readonly nav = inject(AppNav);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly memory = injectFilterMemory('rolesFilterText');
  roles: Role[] = [];
  filterText = '';
  reverse = false;
  readonly RolesPerPage = 15;
  pager = { page: 1 };

  ngOnInit(): void {
    this.api.list().subscribe((data) => (this.roles = data));
    this.filterText = this.memory.read();
    autofocus(this.host.nativeElement);
  }

  routeTo(id: number): void {
    this.nav.go('/admin/viewrole/' + id);
  }

  isRoleEnable(value: boolean | undefined): boolean | undefined {
    return value;
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }
}
