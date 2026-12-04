import { Injectable, inject } from '@angular/core';
import { ApiObservable, ResourceHttp, ResourceSpec } from '../loans/common/resource-http';
import { QueryParams } from '../loans/common/resource-url';
import {
  AccountingClosure,
  AccountingRule,
  AccountingRuleTemplate,
  CurrencyConfig,
  FinancialActivityMapping,
  FinancialActivityMappingTemplate,
  GlAccount,
  GlAccountTemplate,
  JournalEntryPage,
  NamedItem,
  OpeningBalances,
  ProvisioningEntry,
  ProvisioningEntryPage,
} from './accounting.models';
import { CommandResult } from '../loans/loans.models';

/** The Fineract resources of the accounting screens (paths and `$resource` parameter defaults of ResourceFactoryProvider.js). */
const R = {
  offices: { path: '/offices/:officeId', defaults: { officeId: '@officeId' } },
  currencies: { path: '/currencies' },
  closures: { path: '/glclosures/:accId', defaults: { accId: '@accId' } },
  glAccounts: { path: '/glaccounts/:glAccountId', defaults: { glAccountId: '@glAccountId' } },
  glAccountTemplate: { path: '/glaccounts/template' },
  rules: { path: '/accountingrules/:accountingRuleId', defaults: { accountingRuleId: '@accountingRuleId' } },
  ruleTemplate: { path: '/accountingrules/template' },
  journalEntries: { path: '/journalentries/:trxid', defaults: { trxid: '@transactionId' } },
  paymentTypes: { path: '/paymenttypes/:paymentTypeId', defaults: { paymentTypeId: '@paymentTypeId' } },
  mappings: { path: '/financialactivityaccounts/:mappingId', defaults: { mappingId: '@mappingId' } },
  provisioningEntries: { path: '/provisioningentries/:entryId', defaults: { entryId: '@entryId' } },
  provisioningJournals: { path: '/journalentries/provisioning' },
  provisioningEntriesSearch: { path: '/provisioningentries/entries' },
  provisioningCategories: { path: '/provisioningcategory' },
  loanProducts: { path: '/loanproducts/:loanProductId/:resourceType', defaults: { resourceType: '@resourceType', loanProductId: '@loanProductId' } },
  runAccruals: { path: '/runaccruals' },
  openingBalance: { path: '/journalentries/openingbalance' },
} satisfies Record<string, ResourceSpec>;

/**
 * Typed Fineract API of the accounting screens. Each method sends the request of the legacy `ResourceFactory` action
 * named in its comment (same method, URL, query string and body; `@field` defaults are read from the body like
 * `$resource`).
 */
@Injectable({ providedIn: 'root' })
export class AccountingApi {
  private readonly rh = inject(ResourceHttp);

  /** `officeResource.getAllOffices`. */
  offices(): ApiObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.offices);
  }
  /** `currencyConfigResource.get({fields: 'selectedCurrencyOptions'})`. */
  currencies(params: QueryParams): ApiObservable<CurrencyConfig> {
    return this.rh.get<CurrencyConfig>(R.currencies, params);
  }

  // ----- closures -----
  /** `accountingClosureResource.get`. */
  closures(params: QueryParams): ApiObservable<AccountingClosure[]> {
    return this.rh.get<AccountingClosure[]>(R.closures, params);
  }
  /** `accountingClosureResource.getView`. */
  closure(params: QueryParams): ApiObservable<AccountingClosure> {
    return this.rh.get<AccountingClosure>(R.closures, params);
  }
  /** `accountingClosureResource.save(body)`. */
  createClosure(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.closures, {}, body);
  }
  /** `accountingClosureResource.delete`. */
  deleteClosure(params: QueryParams): ApiObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.closures, params, {});
  }

  // ----- GL accounts -----
  /** `accountCoaResource.getAllAccountCoas`. */
  glAccounts(params: QueryParams = {}): ApiObservable<GlAccount[]> {
    return this.rh.get<GlAccount[]>(R.glAccounts, params);
  }
  /** `accountCoaResource.get`. */
  glAccount(params: QueryParams): ApiObservable<GlAccountTemplate> {
    return this.rh.get<GlAccountTemplate>(R.glAccounts, params);
  }
  /** `accountCoaTemplateResource.get`. */
  glAccountTemplate(params: QueryParams): ApiObservable<GlAccountTemplate> {
    return this.rh.get<GlAccountTemplate>(R.glAccountTemplate, params);
  }
  /** `accountCoaResource.save(body)`. */
  createGlAccount(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.glAccounts, {}, body);
  }
  /** `accountCoaResource.update`. */
  updateGlAccount(params: QueryParams, body: unknown): ApiObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.glAccounts, params, body);
  }
  /** `accountCoaResource.delete`. */
  deleteGlAccount(params: QueryParams): ApiObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.glAccounts, params, {});
  }

  // ----- accounting rules -----
  /** `accountingRulesResource.getAllRules` (action default `associations: 'all'`). */
  rulesWithAssociations(params: QueryParams): ApiObservable<AccountingRule[]> {
    return this.rh.get<AccountingRule[]>(R.rules, params, { associations: 'all' });
  }
  /** `accountingRulesResource.get`. */
  rules(): ApiObservable<AccountingRule[]> {
    return this.rh.get<AccountingRule[]>(R.rules);
  }
  /** `accountingRulesResource.getById` (action default `accountingRuleId: '@accountingRuleId'`). */
  rule(params: QueryParams): ApiObservable<AccountingRuleTemplate> {
    return this.rh.get<AccountingRuleTemplate>(R.rules, params, { accountingRuleId: '@accountingRuleId' });
  }
  /** `accountingRulesTemplateResource.get`. */
  ruleTemplate(): ApiObservable<AccountingRuleTemplate> {
    return this.rh.get<AccountingRuleTemplate>(R.ruleTemplate);
  }
  /** `accountingRulesResource.save(body)`. */
  createRule(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.rules, {}, body);
  }
  /** `accountingRulesResource.update`. */
  updateRule(params: QueryParams, body: unknown): ApiObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.rules, params, body);
  }
  /** `accountingRulesResource.delete`. */
  deleteRule(params: QueryParams): ApiObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.rules, params, {});
  }

  // ----- journal entries -----
  /** `journalEntriesResource.get` (action default `transactionId: '@transactionId'`). */
  journalEntry(params: QueryParams): ApiObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.journalEntries, params, { transactionId: '@transactionId' });
  }
  /** `journalEntriesResource.search`. */
  searchJournalEntries(params: QueryParams): ApiObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.journalEntries, params);
  }
  /** `journalEntriesResource.save([params,] body)`. */
  createJournalEntry(params: QueryParams, body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.journalEntries, params, body);
  }
  /** `journalEntriesResource.reverse(body)`: the transaction id goes in the path (`@transactionId` of the body). */
  reverseJournalEntry(body: { transactionId: string; comments: string }): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.journalEntries, {}, body, { command: 'reverse' });
  }
  /** `paymentTypeResource.getAll`. */
  paymentTypes(): ApiObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.paymentTypes);
  }
  /** `officeOpeningResource.get`. */
  openingBalances(params: QueryParams): ApiObservable<OpeningBalances> {
    return this.rh.get<OpeningBalances>(R.openingBalance, params);
  }
  /** `periodicAccrualAccountingResource.run(body)`. */
  runAccruals(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.runAccruals, {}, body);
  }

  // ----- financial activity mappings -----
  /** `officeToGLAccountMappingResource.getAll`. */
  mappings(): ApiObservable<FinancialActivityMapping[]> {
    return this.rh.get<FinancialActivityMapping[]>(R.mappings);
  }
  /** `officeToGLAccountMappingResource.get` (action default `mappingId: '@mappingId'`). */
  mapping<T = FinancialActivityMapping>(params: QueryParams): ApiObservable<T> {
    return this.rh.get<T>(R.mappings, params, { mappingId: '@mappingId' });
  }
  /** `officeToGLAccountMappingResource.withTemplate`. */
  mappingWithTemplate(params: QueryParams): ApiObservable<FinancialActivityMappingTemplate> {
    return this.rh.get<FinancialActivityMappingTemplate>(R.mappings, params, { mappingId: '@mappingId', template: 'true' });
  }
  /** `officeToGLAccountMappingResource.create(body)`. */
  createMapping(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.mappings, {}, body);
  }
  /** `officeToGLAccountMappingResource.update`. */
  updateMapping(params: QueryParams, body: unknown): ApiObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.mappings, params, body, { mappingId: '@mappingId' });
  }
  /** `officeToGLAccountMappingResource.delete`. */
  deleteMapping(params: QueryParams): ApiObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.mappings, params, {}, { mappingId: '@mappingId' });
  }

  // ----- provisioning -----
  /** `provisioningentries.post(body)`. */
  createProvisioningEntry(body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.provisioningEntries, {}, body);
  }
  /** `provisioningentries.getAll`. */
  provisioningEntries(params: QueryParams): ApiObservable<ProvisioningEntryPage> {
    return this.rh.get<ProvisioningEntryPage>(R.provisioningEntries, params);
  }
  /** `provisioningentries.get`. */
  provisioningEntry(params: QueryParams): ApiObservable<ProvisioningEntry> {
    return this.rh.get<ProvisioningEntry>(R.provisioningEntries, params);
  }
  /** `provisioningentries.createJournals` / `.reCreateProvisioningEntries`. */
  provisioningCommand(command: 'createjournalentry' | 'recreateprovisioningentry', params: QueryParams, body: unknown): ApiObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.provisioningEntries, params, body, { command });
  }
  /** `provisioningentriesSearch.get`. */
  searchProvisioningEntries(params: QueryParams): ApiObservable<ProvisioningEntryPage> {
    return this.rh.get<ProvisioningEntryPage>(R.provisioningEntriesSearch, params);
  }
  /** `provisioningjournals.get`. */
  provisioningJournals(params: QueryParams): ApiObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.provisioningJournals, params);
  }
  /** `provisioningcategory.getAll`. */
  provisioningCategories(): ApiObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.provisioningCategories);
  }
  /** `loanProductResource.getAllLoanProducts`. */
  loanProducts(): ApiObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.loanProducts);
  }
}
