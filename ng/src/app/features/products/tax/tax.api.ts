import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiDate, EnumOption, NamedOption, Id, seg } from '../common/product-http';
import { CommandResult, apiPath } from '../../../core/api-url';

export interface GlAccountOptions {
  assetAccountOptions?: NamedOption[];
  liabilityAccountOptions?: NamedOption[];
  equityAccountOptions?: NamedOption[];
  incomeAccountOptions?: NamedOption[];
  expenseAccountOptions?: NamedOption[];
}

export interface TaxComponent {
  id: number;
  name?: string;
  percentage?: number;
  debitAccountType?: EnumOption;
  debitAccount?: NamedOption;
  creditAccountType?: EnumOption;
  creditAccount?: NamedOption;
  startDate?: ApiDate;
}

export interface TaxComponentTemplate {
  glAccountOptions?: GlAccountOptions;
  glAccountTypeOptions?: EnumOption[];
}

export interface TaxAssociation {
  id: number;
  taxComponent: { id: number; name?: string };
  startDate?: ApiDate;
  endDate?: ApiDate;
}

export interface TaxGroup {
  id: number;
  name?: string;
  taxAssociations?: TaxAssociation[];
  taxComponents?: NamedOption[];
}

export interface TaxGroupTemplate {
  taxComponents?: NamedOption[];
}

/** Request body of tax component create/update. */
export interface TaxComponentForm {
  name?: string;
  percentage?: number | string;
  debitAccountType?: number;
  debitAcountId?: number;
  creditAccountType?: number;
  creditAcountId?: number;
  locale?: string;
  dateFormat?: string;
  startDate?: string;
}

/** One row of a tax group request. */
export interface TaxGroupComponentBody {
  id?: number;
  taxComponentId?: number;
  startDate?: string;
  endDate?: string;
}

export interface TaxGroupForm {
  name?: string;
  locale?: string;
  dateFormat?: string;
  taxComponents?: TaxGroupComponentBody[];
}

/** `taxcomponent`, `taxcomponenttemplate`, `taxgroup`, `taxgrouptemplate` of ResourceFactoryProvider.js. */
@Injectable({ providedIn: 'root' })
export class TaxApi {
  private readonly http = inject(HttpClient);

  components(): Observable<TaxComponent[]> {
    return this.http.get<TaxComponent[]>(apiPath('/taxes/component'));
  }

  component(id: Id, template: 'true' | 'false'): Observable<TaxComponent> {
    return this.http.get<TaxComponent>(apiPath('/taxes/component' + seg(id), { template }));
  }

  componentTemplate(): Observable<TaxComponentTemplate> {
    return this.http.get<TaxComponentTemplate>(apiPath('/taxes/component/template'));
  }

  createComponent(body: TaxComponentForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/taxes/component'), body);
  }

  updateComponent(id: Id, body: TaxComponentForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/taxes/component' + seg(id)), body);
  }

  groups(): Observable<TaxGroup[]> {
    return this.http.get<TaxGroup[]>(apiPath('/taxes/group'));
  }

  group(id: Id, template: 'true' | 'false'): Observable<TaxGroup> {
    return this.http.get<TaxGroup>(apiPath('/taxes/group' + seg(id), { template }));
  }

  groupTemplate(): Observable<TaxGroupTemplate> {
    return this.http.get<TaxGroupTemplate>(apiPath('/taxes/group/template'));
  }

  createGroup(body: TaxGroupForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/taxes/group'), body);
  }

  updateGroup(id: Id, body: TaxGroupForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/taxes/group' + seg(id)), body);
  }
}
