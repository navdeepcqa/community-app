import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface Code {
  id: number;
  name: string;
  systemDefined?: boolean;
}

export interface CodeValue {
  id: number;
  name: string;
  description?: string;
  position?: number;
  active?: boolean;
  /** Screen state: the row is in edit mode (code view). */
  edit?: boolean;
}

export interface CodeValueForm {
  name?: string;
  description?: string;
  position?: number | string;
  isActive?: boolean;
}

/** `/codes` and `/codes/:id/codevalues` (legacy `codeResources`, `codeValueResource`). */
@Injectable({ providedIn: 'root' })
export class CodesApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Code[]> {
    return this.http.get<Code[]>(['codes']);
  }

  get(codeId: string | number | undefined): QuietObservable<Code> {
    return this.http.get<Code>(['codes', codeId]);
  }

  create(body: { name?: string }): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['codes'], body);
  }

  update(codeId: string | number | undefined, body: { name?: string }): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['codes', codeId], body);
  }

  delete(codeId: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['codes', codeId]);
  }

  values(codeId: string | number | undefined): QuietObservable<CodeValue[]> {
    return this.http.get<CodeValue[]>(['codes', codeId, 'codevalues']);
  }

  createValue(codeId: string | number | undefined, body: CodeValueForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['codes', codeId, 'codevalues'], body);
  }

  updateValue(codeId: string | number | undefined, valueId: number, body: CodeValueForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['codes', codeId, 'codevalues', valueId], body);
  }

  deleteValue(codeId: string | number | undefined, valueId: number): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['codes', codeId, 'codevalues', valueId]);
  }
}
