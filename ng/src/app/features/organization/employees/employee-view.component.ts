import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { DateFormatPipe } from '../../../shared/pipes';
import { Employee, EmployeesApi } from './employees.api';

/** Route `#/viewemployee/:id` (S2-R003). Port of viewemployee.html + ViewEmployeeController.js. */
@Component({
  selector: 'mifos-employee-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [TranslatePipe, HasPermissionDirective, DateFormatPipe],
  template: `
    @let employee = data();
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/employees">{{ 'label.anchor.manageemployees' | translate }}</a></li>
        <li class="active breadcrumb-item">{{ employee?.firstname }}&nbsp;&nbsp;{{ employee?.lastname }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ employee?.displayName }}</h4>
            <div class="float-end">
              <div class="btn-group">
                <a
                  [attr.href]="'#/editemployee/' + (employee?.id ?? '')"
                  class="btn btn-primary"
                  [mifosHasPermission]="'UPDATE_STAFF'"
                  ><i class="fa fa-edit "></i>&nbsp;&nbsp;{{ 'label.button.edit' | translate }}</a
                >
              </div>
            </div>
          </div>
          <br />
          <div class="row">
            <div class="col-md-6">
              <table class="table table-bordered table-striped">
                <tbody>
<tr>
                  <td width="20%">{{ 'label.heading.firstname' | translate }}</td>
                  <td width="80%">{{ employee?.firstname }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.heading.lastname' | translate }}</td>
                  <td>{{ employee?.lastname }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.heading.office' | translate }}</td>
                  <td>{{ employee?.officeName }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.heading.isLoanOfficer' | translate }}</td>
                  <td>{{ employee?.isLoanOfficer }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.heading.mobileNo' | translate }}</td>
                  <td>{{ employee?.mobileNo }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.active' | translate }}</td>
                  <td>{{ employee?.isActive }}</td>
                </tr>
                <tr>
                  <td>{{ 'label.heading.joiningDate' | translate }}</td>
                  <td>{{ employee?.joiningDate | dateFormat }}</td>
                </tr>
</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EmployeeViewComponent implements OnInit {
  readonly staffId = input<string | number | null>(null);
  private readonly api = inject(EmployeesApi);
  readonly data = signal<Employee | null>(null);

  ngOnInit(): void {
    this.api.get(this.staffId()!).subscribe((d) => this.data.set(d));
  }
}
