import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';

export interface Role {
  id: number;
  name: string;
}

export interface ClientBasics {
  firstname?: string;
  lastname?: string;
  officeId?: number;
  staffId?: number;
}

export interface SelfServiceUserForm {
  isSelfServiceUser: boolean;
  sendPasswordToEmail: boolean;
  roles: number[];
  username?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  officeId?: number;
  staffId?: number;
  clients?: string[];
  passwordNeverExpires?: boolean;
  password?: string;
  repeatPassword?: string;
}

/** `userTemplateResource` (`/users/template`), `clientResource.get` and `userListResource.save` (`POST /users`). */
@Injectable({ providedIn: 'root' })
export class SelfServiceApi {
  private readonly http = inject(HttpClient);

  userTemplate(): Observable<{ availableRoles?: Role[] }> {
    return this.http.get<{ availableRoles?: Role[] }>(API_VERSION_PATH + '/users/template');
  }

  client(clientId: string | null): Observable<ClientBasics> {
    return this.http.get<ClientBasics>(API_VERSION_PATH + '/clients' + (clientId ? '/' + encodeURIComponent(clientId) : ''));
  }

  createUser(body: SelfServiceUserForm): Observable<{ resourceId: number }> {
    return this.http.post<{ resourceId: number }>(API_VERSION_PATH + '/users', body);
  }
}
