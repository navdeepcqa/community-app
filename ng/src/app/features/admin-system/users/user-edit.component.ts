import { ChangeDetectionStrategy, Component, OnInit, Input } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/edituser/:id` (S3-R012). Port of views/administration/edituser.html + EditUserController.js. */
@Component({
  selector: 'mifos-user-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './user-edit.component.html',
})
export class UserEditComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  formData: Any = { roles: [] };
  offices: Any[] = [];
  user: Any = [];
  userId: Any;
  available: Any[] = [];
  selected: Any[] = [];
  selectedRoles: Any[] = [];
  availableRoles: Any[] = [];
  staffs: Any;

  addRole(): void {
    for (const i in this.available) {
      for (const j in this.availableRoles) {
        if (this.availableRoles[j].id == this.available[i]) {
          this.selectedRoles.push({ id: this.available[i], name: this.availableRoles[j].name });
          this.availableRoles.splice(+j, 1);
        }
      }
    }
    for (const i in this.available) {
      for (const j in this.selectedRoles) {
        if (this.selectedRoles[j].id == this.available[i]) {
          this.available.splice(+i, 1);
        }
      }
    }
  }

  removeRole(): void {
    for (const i in this.selected) {
      for (const j in this.selectedRoles) {
        if (this.selectedRoles[j].id == this.selected[i]) {
          this.availableRoles.push({ id: this.selected[i], name: this.selectedRoles[j].name });
          this.selectedRoles.splice(+j, 1);
        }
      }
    }
    for (const i in this.selected) {
      for (const j in this.availableRoles) {
        if (this.availableRoles[j].id == this.selected[i]) {
          this.selected.splice(+i, 1);
        }
      }
    }
  }

  getOfficeStaff(): void {
    this.resourceFactory.employeeResource
      .getAllEmployees({ officeId: this.formData.officeId })
      .subscribe((data: Any) => (this.staffs = data));
  }

  ngOnInit(): void {
    this.resourceFactory.userListResource.get({ userId: this.id, template: 'true' }).subscribe((data: Any) => {
      this.formData.username = data.username;
      this.formData.firstname = data.firstname;
      this.formData.lastname = data.lastname;
      this.formData.email = data.email;
      this.formData.officeId = data.officeId;
      this.getOfficeStaff();
      if (data.staff) {
        this.formData.staffId = data.staff.id;
      }
      this.selectedRoles = data.selectedRoles;
      this.availableRoles = data.availableRoles;
      this.userId = data.id;
      this.offices = data.allowedOffices;
      this.formData.passwordNeverExpires = data.passwordNeverExpires;
    });
  }

  submit(): void {
    for (const i in this.selectedRoles) {
      this.formData.roles.push(this.selectedRoles[i].id);
    }
    this.resourceFactory.userListResource.update({ userId: this.userId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewuser/' + data.resourceId);
    });
  }
}
