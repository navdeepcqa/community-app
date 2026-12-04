import { ChangeDetectionStrategy, Component, ElementRef, EnvironmentInjector, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LocaleService } from '../../core/locale.service';
import { NavigationService } from '../../core/navigation.service';
import { ShellState } from '../../shell/shell-state.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { ActiveModal, ModalService } from '../../shared/ui-bootstrap';

interface UserData {
  userId?: number;
  username?: string;
  officeName?: string;
  authenticated?: boolean;
  roles?: { name: string; description: string }[];
}

/** The "password.html" dialog of views/profile.html (UpdatePasswordCtrl). */
@Component({
  selector: 'mifos-change-password',
  standalone: true,
  imports: [TranslatePipe, ApiValidateComponent],
  template: `
    <div class="modal-header silver">
      <h3 class="bolder">{{ 'label.heading.changepassword' | translate }}</h3>
    </div>
    <mifos-api-validate />
    <br />
    <div class="modal-body form-horizontal">
      <div class="form-group">
        <label class="control-label col-sm-4" for="password">{{ 'label.input.password' | translate }}<span class="required">*</span></label>
        <div class="col-sm-5">
          <input type="password" id="password" class="form-control" (input)="set('password', $event)" />
        </div>
      </div>
      <div class="form-group">
        <label class="control-label col-sm-4" for="repeatPassword">{{ 'label.input.repeatpassword' | translate }}<span class="required">*</span></label>
        <div class="col-sm-5">
          <input type="password" id="repeatPassword" class="form-control" (input)="set('repeatPassword', $event)" />
        </div>
      </div>
    </div>
    <div class="modal-footer silver">
      <button class="btn btn-warning" (click)="modal.dismiss('cancel')">{{ 'label.button.cancel' | translate }}</button>
      <button class="btn btn-primary" (click)="save()">{{ 'label.button.save' | translate }}</button>
    </div>
  `,
})
export class ChangePasswordComponent {
  readonly modal = inject(ActiveModal);
  private readonly api = inject(ApiService);
  private readonly nav = inject(NavigationService);
  userId: number | undefined;
  onLogout: () => void = () => undefined;
  private readonly formData: Record<string, string> = {};

  set(key: string, event: Event): void {
    this.formData[key] = (event.target as HTMLInputElement).value;
  }

  save(): void {
    this.api.put<{ resourceId: number }>(`users/${this.userId}`, this.formData).subscribe({
      next: (data) => {
        this.modal.close('modal');
        if (data.resourceId == this.userId) {
          this.onLogout();
        }
      },
      error: () => undefined,
    });
  }
}

/** Route `#/profile` (S1-R012). Port of views/profile.html + ProfileController.js. */
@Component({
  selector: 'mifos-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, HasPermissionDirective],
  template: `
    <div class="content-container">
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4 class="ng-binding"><i class="fa fa-user"></i>&nbsp;{{ 'label.heading.userprofile' | translate }}</h4>
          </div>
          <div class="row">
            <div class="col-md-6"></div>
            <div class="col-md-6">
              <div class="pull-right">
                <a href="#/admin/roles" [mifosHasPermission]="'READ_ROLE'" class="btn btn-primary ng-binding">{{ 'label.button.viewpermissions' | translate }}</a>
                <button type="button" class="btn btn-primary" (click)="updatePassword()">
                  <i class="fa fa-cog "></i>
                  {{ 'label.button.changepassword' | translate }}
                </button>
              </div>
            </div>
          </div>
          <br />
          <div class="">
            <div class="row">
              <div class="col-sm-6 col-md-6">
                <table class="table view-table table-bordered">
                  <tr><th>{{ 'label.heading.userid' | translate }}</th><td>{{ user.userId }}</td></tr>
                  <tr><th>{{ 'label.heading.username' | translate }}</th><td>{{ user.username }}</td></tr>
                  <tr><th>{{ 'label.heading.office' | translate }}</th><td>{{ user.officeName }}</td></tr>
                  <tr><th>{{ 'label.heading.status' | translate }}</th><td>{{ status }}</td></tr>
                  <tr><th>{{ 'label.heading.language' | translate }}</th><td>{{ languageName() }}</td></tr>
                  <tr><th>{{ 'label.heading.primaryemail' | translate }}</th><td>{{ email() }}</td></tr>
                </table>
              </div>
            </div>
            <div class="row">
              <div class="col-sm-6 col-md-6">
                <table class="table view-table table-bordered">
                  <tr class="graybg">
                    <th>{{ 'label.heading.role' | translate }}</th>
                    <th>{{ 'label.heading.description' | translate }}</th>
                  </tr>
                  @for (role of user.roles ?? []; track $index) {
                    <tr>
                      <td>{{ role.name }}</td>
                      <td>{{ role.description }}</td>
                    </tr>
                  }
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ProfileComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly storage = inject(LocalStorageService);
  private readonly nav = inject(NavigationService);
  private readonly modals = inject(ModalService);
  private readonly env = inject(EnvironmentInjector);
  private readonly locale = inject(LocaleService);
  private readonly shell = inject(ShellState);

  readonly user: UserData = (this.storage.get<UserData>('userData') as UserData) ?? {};
  readonly status = this.user.authenticated == true ? 'Authenticated' : 'Not Authenticated';
  readonly email = signal<string | undefined>(undefined);

  ngOnInit(): void {
    this.api.get<{ email?: string }>(`users/${this.user.userId}`).subscribe({ next: (d) => this.email.set(d.email), error: () => undefined });
  }

  /** `optlang.name` from MainController (the language chosen in the user menu). */
  languageName(): string {
    return this.locale.optlang?.name ?? '';
  }

  updatePassword(): void {
    this.modals.open(
      ChangePasswordComponent,
      (dialog) => {
        dialog.userId = this.user.userId;
        // ProfileController calls MainController's logout() when the signed-in user's password changed.
        dialog.onLogout = () => this.shell.logout();
      },
      this.env,
    );
  }
}
