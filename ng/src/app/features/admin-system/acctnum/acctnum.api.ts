import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

export interface EnumOption {
  id: number;
  code: string;
  value: string;
}

export interface AccountNumberFormat {
  id: number;
  accountType: EnumOption;
  prefixType?: EnumOption;
  prefixCharacter?: string;
  prefixTypeOptions?: Record<string, EnumOption[]>;
}

export interface AccountNumberTemplate {
  accountTypeOptions: EnumOption[];
  prefixTypeOptions: Record<string, EnumOption[]>;
}

export interface AccountNumberForm {
  accountType?: number;
  prefixType?: number;
  prefixCharacter?: string;
}

export interface GlobalConfiguration {
  id?: number;
  name?: string;
  enabled: boolean;
  value?: number;
  stringValue?: string;
  description?: string;
  trapDoor?: boolean;
}

/** `/accountnumberformats` (legacy `accountNumberResources`, `accountNumberTemplateResource`). */
@Injectable({ providedIn: 'root' })
export class AccountNumberApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<AccountNumberFormat[]> {
    return this.http.get<AccountNumberFormat[]>(['accountnumberformats']);
  }

  get(id: string | number | undefined, template = false): QuietObservable<AccountNumberFormat> {
    return this.http.get<AccountNumberFormat>(['accountnumberformats', id], template ? { template: true } : null);
  }

  template(): QuietObservable<AccountNumberTemplate> {
    return this.http.get<AccountNumberTemplate>(['accountnumberformats', 'template']);
  }

  create(body: AccountNumberForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['accountnumberformats'], body);
  }

  update(id: string | number | undefined, body: AccountNumberForm | undefined): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['accountnumberformats', id], body);
  }

  delete(id: string | number | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['accountnumberformats', id]);
  }

  /** Global configuration 40, the account number length limit for prefixes (`GET /configurations/40`). */
  lengthConfiguration(): QuietObservable<GlobalConfiguration> {
    return this.http.get<GlobalConfiguration>(['configurations', 40]);
  }
}
