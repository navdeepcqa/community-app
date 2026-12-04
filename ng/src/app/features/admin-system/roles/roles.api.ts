import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface Role {
  id: number;
  name?: string;
  description?: string;
  disabled?: boolean;
}

export interface PermissionUsage {
  grouping: string;
  code: string;
  entityName?: string;
  actionName?: string;
  selected: boolean;
}

export interface RolePermissions extends Role {
  permissionUsageData: PermissionUsage[];
}

/** `/roles` and `/roles/:id/permissions` (legacy `roleResource`, `rolePermissionResource`). */
@Injectable({ providedIn: 'root' })
export class RolesApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Role[]> {
    return this.http.get<Role[]>(['roles']);
  }

  create(body: { name?: string; description?: string }): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['roles'], body);
  }

  delete(roleId: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['roles', roleId]);
  }

  /**
   * `POST /roles/:id?command=disable|enable`. The legacy call passed `{roleId, command}` as the body (the URL took
   * them from the body through `@roleId`/`@command`), so the body carries them too.
   */
  command(roleId: string | number | undefined, command: 'disable' | 'enable'): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['roles', roleId], { roleId, command }, { command });
  }

  permissions(roleId: string | number | undefined): QuietObservable<RolePermissions> {
    return this.http.get<RolePermissions>(['roles', roleId, 'permissions']);
  }

  updatePermissions(roleId: string | number | undefined, permissions: Record<string, boolean>): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['roles', roleId, 'permissions'], { permissions });
  }
}
