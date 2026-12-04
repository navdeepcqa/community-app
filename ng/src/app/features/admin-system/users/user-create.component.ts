import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { RolePicker } from './user-roles';
import { IdName, Staff, UserForm, UsersApi } from './users.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/createuser/` (S3-R010). Port of views/administration/createuser.html + CreateUserController.js. */
@Component({
  selector: 'mifos-user-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './user-create.component.html',
})
export class UserCreateComponent implements OnInit {
  private readonly api = inject(UsersApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** The legacy name pattern (unanchored test, like AngularJS `ng-pattern` with a regex literal). */
  readonly namePattern = /(^[A-z])[A-z.'-]*/;

  offices: IdName[] = [];
  formData: UserForm = { sendPasswordToEmail: true, roles: [] };
  readonly roles = new RolePicker();
  staffs: Staff[] | undefined;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show API errors. */
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.offices = data.allowedOffices;
      this.roles.availableRoles = data.availableRoles;
    });
  }

  getOfficeStaff(): void {
    this.api.staffOfOffice(this.formData.officeId).subscribe((data) => (this.staffs = data));
  }

  submit(): void {
    for (const role of this.roles.selectedRoles) {
      this.formData.roles.push(role.id);
    }
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewuser/' + data.resourceId));
  }
}
