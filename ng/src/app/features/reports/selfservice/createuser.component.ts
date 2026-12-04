import { ChangeDetectionStrategy, Component, Injector, OnInit, TemplateRef, inject, input, viewChild } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportDialogs, quiet } from '../reports-common';
import { Role, SelfServiceApi, SelfServiceUserForm } from './selfservice.api';

/**
 * `#/selfservice/createuser/:clientId` (S9-R023). Port of `views/selfservice/createuser.html` +
 * CreateSelfServiceUserController: the client's name/office prefilled, the "Self Service User" role assigned,
 * POST /users, then the "account activated" dialog.
 */
@Component({
  selector: 'mifos-r-createuser',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './createuser.html',
})
export class CreateuserComponent implements OnInit {
  readonly clientId = input<string | null>(null);
  private readonly api = inject(SelfServiceApi);
  private readonly dialogs = inject(ReportDialogs);
  private readonly injector = inject(Injector);
  private readonly successDialog = viewChild.required<TemplateRef<unknown>>('successDialog');

  accountActive = false;
  availableRoles: Role[] | undefined = [];
  selectedRoles: Role[] = [];
  attempted: Record<string, boolean> = {};
  formData: SelfServiceUserForm = { isSelfServiceUser: true, sendPasswordToEmail: true, roles: [] };

  ngOnInit(): void {
    quiet(this.api.userTemplate(), (data) => {
      this.availableRoles = data.availableRoles;
      this.selectedRoles = (data.availableRoles ?? []).filter((role) => role.name == 'Self Service User');
    });
    const clientId = this.clientId();
    quiet(this.api.client(clientId), (data) => {
      this.formData.firstname = data.firstname;
      this.formData.lastname = data.lastname;
      this.formData.email = '';
      this.formData.officeId = data.officeId;
      this.formData.staffId = data.staffId;
      this.formData.clients = [clientId as string];
    });
  }

  submit(): void {
    for (const role of this.selectedRoles) {
      this.formData.roles.push(role.id);
    }
    quiet(this.api.createUser(this.formData), () => {
      this.accountActive = true;
      this.dialogs.open(this.successDialog(), this.injector, (dialog) => ({ cancel: () => dialog.dismiss('cancel') }));
    });
  }
}
