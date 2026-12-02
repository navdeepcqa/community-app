import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/admin/addrole` (S3-R003). Port of views/administration/addrole.html + CreateRoleController.js. */
@Component({
  selector: 'mifos-role-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './role-create.component.html',
})
export class RoleCreateComponent extends LegacyScreen {
  formData: Any = {};

  submit(): void {
    this.resourceFactory.roleResource.save({}, this.formData).subscribe((data: Any) => {
      this.location.path('/admin/viewrole/' + data.resourceId);
    });
  }
}
