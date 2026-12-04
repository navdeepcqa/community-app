import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../../core/api-config';
import { legacyParams } from '../reports-common';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface SearchResult {
  entityId: number;
  entityType?: string;
  subEntityType?: string;
  entityName?: string;
  entityAccountNo?: string;
  parentId?: number;
  parentName?: string;
  parentType?: string;
}

/** Fineract account summaries (loan/savings/share lists); account rows are rendered field by field. */
export interface AccountsSummary {
  loanAccounts?: any[];
  savingsAccounts?: any[];
  shareAccounts?: any[];
}

export interface EntitySummary {
  id?: number;
  name?: string;
  displayName?: string;
  status?: { value?: string; code?: string };
}

export interface SearchTemplate {
  loanProducts?: { id: number; name: string }[];
  offices?: { id: number; name: string }[];
}

/** The advanced (ad-hoc) loan search request (AdHocQuerySearchController builds it field by field). */
export interface AdHocSearchQuery {
  locale: string;
  dateFormat: string;
  entities?: string[];
  loanStatus?: string[];
  loanProducts?: string[];
  offices?: string[];
  loanDateOption?: string;
  loanFromDate?: string;
  loanToDate?: string;
  includeOutStandingAmountPercentage?: boolean;
  outStandingAmountPercentageCondition?: string;
  minOutStandingAmountPercentage?: string;
  maxOutStandingAmountPercentage?: string;
  outStandingAmountPercentage?: string;
  includeOutstandingAmount?: boolean;
  outstandingAmountCondition?: string;
  minOutstandingAmount?: string;
  maxOutstandingAmount?: string;
  outstandingAmount?: string;
}

export interface AdHocSearchSummary {
  officeName?: string;
  loanProductName?: string;
  count?: number;
  loanOutStanding?: number;
  percentage?: number;
}

export interface AdHocClientResult {
  clientAccountNo?: string;
  clientName?: string;
  loanProductId?: number;
  loanProductName?: string;
  disbursedDate?: string | number[] | null;
  maturedDate?: string | number[] | null;
  disbursementAmount?: number;
  principalOutstanding?: number;
  principalRepaid?: number;
  arrearsAmount?: number;
  interestOutstanding?: number;
  interestRepaid?: number;
}

/**
 * `globalSearch` (`/search`), the client/group/center summaries the result list opens (`clientResource`,
 * `clientAccountResource`, `groupResource`, `groupAccountResource`, `centerResource`, `centerAccountResource`) and the
 * advanced search (`globalSearchTemplateResource`, `globalAdHocSearchResource`: `/search/advance/`, which
 * `$resource` sends without the trailing slash).
 */
@Injectable({ providedIn: 'root' })
export class SearchApi {
  private readonly http = inject(HttpClient);
  private readonly base = API_VERSION_PATH;

  search(params: { query?: string; resource?: string; exactMatch?: string }): Observable<SearchResult[]> {
    return this.http.get<SearchResult[]>(`${this.base}/search`, { params: legacyParams(params) });
  }

  client(id: number): Observable<EntitySummary> {
    return this.http.get<EntitySummary>(`${this.base}/clients/${id}`);
  }

  clientAccounts(id: number): Observable<AccountsSummary> {
    return this.http.get<AccountsSummary>(`${this.base}/clients/${id}/accounts`);
  }

  group(id: number): Observable<EntitySummary> {
    return this.http.get<EntitySummary>(`${this.base}/groups/${id}`);
  }

  groupAccounts(id: number): Observable<AccountsSummary> {
    return this.http.get<AccountsSummary>(`${this.base}/groups/${id}/accounts`);
  }

  center(id: number): Observable<EntitySummary> {
    return this.http.get<EntitySummary>(`${this.base}/centers/${id}`, { params: { associations: 'groupMembers' } });
  }

  centerAccounts(id: number): Observable<AccountsSummary> {
    return this.http.get<AccountsSummary>(`${this.base}/centers/${id}/accounts`);
  }

  template(): Observable<SearchTemplate> {
    return this.http.get<SearchTemplate>(`${this.base}/search/template`);
  }

  advancedSearch(query: AdHocSearchQuery): Observable<AdHocSearchSummary[]> {
    return this.http.post<AdHocSearchSummary[]>(`${this.base}/search/advance`, query);
  }

  advancedClientDetails(query: AdHocSearchQuery): Observable<AdHocClientResult[]> {
    return this.http.post<AdHocClientResult[]>(`${this.base}/search/advance`, query, { params: { clientInfo: 'true' } });
  }
}
