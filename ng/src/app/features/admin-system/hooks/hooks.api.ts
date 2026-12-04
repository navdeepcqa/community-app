import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface HookSchemaField {
  fieldName: string;
  fieldType: string;
  optional?: boolean;
  placeholder?: string;
}

export interface HookTemplate {
  id?: number;
  name: string;
  schema: HookSchemaField[];
}

export interface HookEntity {
  name: string;
  actions: string[];
}

export interface HookGrouping {
  name: string;
  entities: HookEntity[];
}

export interface HookEvent {
  entityName: string;
  actionName: string;
}

export interface Hook {
  id: number;
  name: string;
  displayName?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  templateId?: number;
  templateName?: string;
  events?: HookEvent[];
  config?: { fieldName: string; fieldValue: string }[];
  templates?: HookTemplate[];
  groupings?: HookGrouping[];
}

export interface HooksTemplate {
  templates: HookTemplate[];
  groupings: HookGrouping[];
}

/** A user-generated document template (`/templates`), offered for SMS Bridge hooks. */
export interface UgdTemplate {
  id: number;
  name: string;
  entity: string;
  type: string;
}

export interface UgdTemplateEntity {
  id: number;
  name: string;
}

export interface HookForm {
  name?: string;
  displayName?: string;
  isActive?: boolean;
  config?: Record<string, unknown>;
  events?: HookEvent[];
  templateId?: number;
}

/** `/hooks` and the document templates they can use (legacy `hookResources`, `hookTemplateResource`, `templateResource`). */
@Injectable({ providedIn: 'root' })
export class HooksApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Hook[]> {
    return this.http.get<Hook[]>(['hooks']);
  }

  get(hookId: string | number | undefined, template = false): QuietObservable<Hook> {
    return this.http.get<Hook>(['hooks', hookId], template ? { template: 'true' } : null);
  }

  template(): QuietObservable<HooksTemplate> {
    return this.http.get<HooksTemplate>(['hooks', 'template']);
  }

  create(body: HookForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['hooks'], body);
  }

  update(hookId: string | number | undefined, body: HookForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['hooks', hookId], body);
  }

  delete(hookId: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['hooks', hookId]);
  }

  /** `GET /templates`. */
  documentTemplates(): QuietObservable<UgdTemplate[]> {
    return this.http.get<UgdTemplate[]>(['templates']);
  }

  /** `GET /templates/template` (the entities templates can belong to). */
  documentTemplateEntities(): QuietObservable<{ entities: UgdTemplateEntity[] }> {
    return this.http.get<{ entities: UgdTemplateEntity[] }>(['templates', 'template']);
  }
}
