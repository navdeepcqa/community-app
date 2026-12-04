import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { RolePicker } from './user-roles';
import { IdName, Staff, UserForm, UsersApi } from './users.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/edituser/:id` (S3-R012). Port of views/administration/edituser.html + EditUserController.js. */
@Component({
  selector: 'mifos-user-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './user-edit.component.html',
})
export class UserEditComponent implements OnInit {
  /** Route `:id`. */
  @Input() id?: string;
  private readonly api = inject(UsersApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;

  formData: UserForm = { roles: [] };
  offices: IdName[] = [];
  userId: number | undefined;
  readonly roles = new RolePicker();
  staffs: Staff[] | undefined;
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.id, true).subscribe((data) => {
      this.formData.username = data.username;
      this.formData.firstname = data.firstname;
      this.formData.lastname = data.lastname;
      this.formData.email = data.email;
      this.formData.officeId = data.officeId;
      this.getOfficeStaff();
      if (data.staff) {
        this.formData.staffId = data.staff.id;
      }
      this.roles.selectedRoles = data.selectedRoles ?? [];
      this.roles.availableRoles = data.availableRoles ?? [];
      this.userId = data.id;
      this.offices = data.allowedOffices ?? [];
      this.formData.passwordNeverExpires = data.passwordNeverExpires;
    });
  }

  getOfficeStaff(): void {
    this.api.staffOfOffice(this.formData.officeId).subscribe((data) => (this.staffs = data));
  }

  submit(): void {
    for (const role of this.roles.selectedRoles) {
      this.formData.roles.push(role.id);
    }
    this.api.update(this.userId, this.formData).subscribe((data) => this.nav.go('/viewuser/' + data.resourceId));
  }
}
