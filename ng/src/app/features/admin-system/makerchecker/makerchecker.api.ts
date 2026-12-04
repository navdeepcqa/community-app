import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface Permission {
  grouping: string;
  code: string;
  entityName?: string;
  actionName?: string;
  selected: boolean;
}

/** `/permissions?makerCheckerable=true` (legacy `permissionResource`): which commands need a checker. */
@Injectable({ providedIn: 'root' })
export class MakerCheckerApi {
  private readonly http = inject(ApiHttp);

  permissions(): QuietObservable<Permission[]> {
    return this.http.get<Permission[]>(['permissions'], { makerCheckerable: true });
  }

  update(permissions: Record<string, boolean>): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['permissions'], { permissions }, { makerCheckerable: true });
  }
}
