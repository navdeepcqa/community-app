import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AppNav } from '../support/app-nav';
import { RolesApi } from './roles.api';

/** Route `#/admin/addrole` (S3-R003). Port of views/administration/addrole.html + CreateRoleController.js. */
@Component({
  selector: 'mifos-role-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './role-create.component.html',
})
export class RoleCreateComponent {
  private readonly api = inject(RolesApi);
  private readonly nav = inject(AppNav);
  formData: { name?: string; description?: string } = {};
  errorDetails: unknown[] | undefined = undefined;

  submit(): void {
    this.api.create(this.formData).subscribe((data) => this.nav.go('/admin/viewrole/' + data.resourceId));
  }
}
