import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface IdName {
  id: number;
  name: string;
}

export interface Staff {
  id: number;
  displayName?: string;
  officeId?: number;
}

export interface AppUser {
  id: number;
  username?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  officeId?: number;
  officeName?: string;
  staff?: Staff;
  passwordNeverExpires?: boolean;
  selectedRoles?: IdName[];
  availableRoles?: IdName[];
  allowedOffices?: IdName[];
}

export interface UserTemplate {
  allowedOffices: IdName[];
  availableRoles: IdName[];
}

/** The user form body (create/edit) and the change-password body. */
export interface UserForm {
  username?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  officeId?: number;
  staffId?: number;
  roles: (number | string)[];
  sendPasswordToEmail?: boolean;
  passwordNeverExpires?: boolean;
  password?: string;
  repeatPassword?: string;
}

/**
 * `/users` and `/users/template` (legacy `userListResource`, `userResource`, `userTemplateResource`), and the staff
 * list of an office (`employeeResource.getAllEmployees`, which always adds `status=all`).
 */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(ApiHttp);

  /** `GET /users` (optionally with `fields=…`). */
  list(fields?: string): QuietObservable<AppUser[]> {
    return this.http.get<AppUser[]>(['users'], { fields });
  }

  get(userId: string | number | undefined, template = false): QuietObservable<AppUser> {
    return this.http.get<AppUser>(['users', userId], template ? { template: 'true' } : null);
  }

  template(): QuietObservable<UserTemplate> {
    return this.http.get<UserTemplate>(['users', 'template']);
  }

  create(body: Partial<UserForm>): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['users'], body);
  }

  update(userId: string | number | undefined, body: Partial<UserForm>): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['users', userId], body);
  }

  delete(userId: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['users', userId]);
  }

  staffOfOffice(officeId: number | undefined): QuietObservable<Staff[]> {
    return this.http.get<Staff[]>(['staff'], { officeId, status: 'all' });
  }
}
