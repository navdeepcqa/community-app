import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

/** A credit bureau Fineract knows (`GET /CreditBureauConfiguration`). */
export interface CreditBureau {
  creditBureauId: number;
  creditBureauName?: string;
  country?: string;
  productName?: string;
  creditBureauSummary?: string;
}

/** A credit bureau added to the organisation. */
export interface OrgCreditBureau {
  organisationCreditBureauId: number;
  alias?: string;
  creditBureauId?: number;
  creditBureauName?: string;
  creditBureauProduct?: string;
  creditBureauCountry?: string;
  creditBureauSummary?: string;
  isActive?: boolean;
}

/** A loan product mapped to an organisation credit bureau. */
export interface CreditBureauMapping {
  creditbureauLoanProductMappingId: number;
  alias?: string;
  creditbureauSummary?: string;
  loanProductName?: string;
  isCreditCheckMandatory?: boolean;
  skipCrediCheckInFailure?: boolean;
  stalePeriod?: number;
  isActive?: boolean;
}

export interface CreditBureauConfiguration {
  creditBureauConfigurationId: number;
  configurationKey?: string;
  value?: string;
  description?: string;
}

export interface LoanProductOption {
  loanProductId: number;
  loanProductName: string;
}

/** `/CreditBureauConfiguration/…` (legacy `creditBureauTemplate`, `creditBureauSummary`, `creditBureauMapping`, …). */
@Injectable({ providedIn: 'root' })
export class CreditBureauApi {
  private readonly http = inject(ApiHttp);

  /** `GET /CreditBureauConfiguration` (the legacy URL ends in `/`, which `$resource` strips). */
  bureaus(): QuietObservable<CreditBureau[]> {
    return this.http.get<CreditBureau[]>(['CreditBureauConfiguration']);
  }

  organisationBureaus(): QuietObservable<OrgCreditBureau[]> {
    return this.http.get<OrgCreditBureau[]>(['CreditBureauConfiguration', 'organisationCreditBureau']);
  }

  addOrganisationBureau(creditBureauId: number | undefined, body: { alias?: string }): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['CreditBureauConfiguration', 'organisationCreditBureau', creditBureauId], body);
  }

  setOrganisationBureauActive(creditBureauId: number, isActive: boolean): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['CreditBureauConfiguration', 'organisationCreditBureau'], { creditBureauId, isActive });
  }

  mappings(): QuietObservable<CreditBureauMapping[]> {
    return this.http.get<CreditBureauMapping[]>(['CreditBureauConfiguration', 'mappings']);
  }

  setMappingActive(creditbureauLoanProductMappingId: number, isActive: boolean): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['CreditBureauConfiguration', 'mappings'], { creditbureauLoanProductMappingId, isActive });
  }

  addMapping(organisationCreditBureauId: number | undefined, body: object): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['CreditBureauConfiguration', 'mappings', organisationCreditBureauId], body);
  }

  loanProducts(): QuietObservable<LoanProductOption[]> {
    return this.http.get<LoanProductOption[]>(['CreditBureauConfiguration', 'loanProduct']);
  }

  configurations(organisationCreditBureauId: string | number | undefined): QuietObservable<CreditBureauConfiguration[]> {
    return this.http.get<CreditBureauConfiguration[]>(['CreditBureauConfiguration', 'config', organisationCreditBureauId]);
  }

  /** PUT CreditBureauConfiguration/configuration/:configurationId (resource `updateCreditBureauConfiguration`). */
  updateConfiguration(configurationId: number | undefined, body: object): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['CreditBureauConfiguration', 'configuration', configurationId], body);
  }

  addConfiguration(creditBureauId: number | undefined, body: object): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['CreditBureauConfiguration', 'configuration', creditBureauId], body);
  }
}
