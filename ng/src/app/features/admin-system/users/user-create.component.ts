import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/createuser/` (S3-R010). Port of views/administration/createuser.html + CreateUserController.js. */
@Component({
  selector: 'mifos-user-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './user-create.component.html',
})
export class UserCreateComponent extends LegacyScreen implements OnInit {
  offices: Any[] = [];
  formData: Any = { sendPasswordToEmail: true, roles: [] };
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
    this.resourceFactory.userTemplateResource.get().subscribe((data: Any) => {
      this.offices = data.allowedOffices;
      this.availableRoles = data.availableRoles;
    });
  }

  submit(): void {
    for (const i in this.selectedRoles) {
      this.formData.roles.push(this.selectedRoles[i].id);
    }
    this.resourceFactory.userListResource.save({}, this.formData).subscribe((data: Any) => {
      this.location.path('/viewuser/' + data.resourceId);
    });
  }
}
