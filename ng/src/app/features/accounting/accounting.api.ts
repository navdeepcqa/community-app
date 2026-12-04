import { Injectable, inject } from '@angular/core';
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
import { QueryParams, QuietObservable } from '../../core/api-url';
import { ResourceHttp, ResourceSpec } from '../../core/resource-http';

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
  offices(): QuietObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.offices);
  }
  /** `currencyConfigResource.get({fields: 'selectedCurrencyOptions'})`. */
  currencies(params: QueryParams): QuietObservable<CurrencyConfig> {
    return this.rh.get<CurrencyConfig>(R.currencies, params);
  }

  // ----- closures -----
  /** `accountingClosureResource.get`. */
  closures(params: QueryParams): QuietObservable<AccountingClosure[]> {
    return this.rh.get<AccountingClosure[]>(R.closures, params);
  }
  /** `accountingClosureResource.getView`. */
  closure(params: QueryParams): QuietObservable<AccountingClosure> {
    return this.rh.get<AccountingClosure>(R.closures, params);
  }
  /** `accountingClosureResource.save(body)`. */
  createClosure(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.closures, {}, body);
  }
  /** `accountingClosureResource.delete`. */
  deleteClosure(params: QueryParams): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.closures, params, {});
  }

  // ----- GL accounts -----
  /** `accountCoaResource.getAllAccountCoas`. */
  glAccounts(params: QueryParams = {}): QuietObservable<GlAccount[]> {
    return this.rh.get<GlAccount[]>(R.glAccounts, params);
  }
  /** `accountCoaResource.get`. */
  glAccount(params: QueryParams): QuietObservable<GlAccountTemplate> {
    return this.rh.get<GlAccountTemplate>(R.glAccounts, params);
  }
  /** `accountCoaTemplateResource.get`. */
  glAccountTemplate(params: QueryParams): QuietObservable<GlAccountTemplate> {
    return this.rh.get<GlAccountTemplate>(R.glAccountTemplate, params);
  }
  /** `accountCoaResource.save(body)`. */
  createGlAccount(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.glAccounts, {}, body);
  }
  /** `accountCoaResource.update`. */
  updateGlAccount(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.glAccounts, params, body);
  }
  /** `accountCoaResource.delete`. */
  deleteGlAccount(params: QueryParams): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.glAccounts, params, {});
  }

  // ----- accounting rules -----
  /** `accountingRulesResource.getAllRules` (action default `associations: 'all'`). */
  rulesWithAssociations(params: QueryParams): QuietObservable<AccountingRule[]> {
    return this.rh.get<AccountingRule[]>(R.rules, params, { associations: 'all' });
  }
  /** `accountingRulesResource.get`. */
  rules(): QuietObservable<AccountingRule[]> {
    return this.rh.get<AccountingRule[]>(R.rules);
  }
  /** `accountingRulesResource.getById` (action default `accountingRuleId: '@accountingRuleId'`). */
  rule(params: QueryParams): QuietObservable<AccountingRuleTemplate> {
    return this.rh.get<AccountingRuleTemplate>(R.rules, params, { accountingRuleId: '@accountingRuleId' });
  }
  /** `accountingRulesTemplateResource.get`. */
  ruleTemplate(): QuietObservable<AccountingRuleTemplate> {
    return this.rh.get<AccountingRuleTemplate>(R.ruleTemplate);
  }
  /** `accountingRulesResource.save(body)`. */
  createRule(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.rules, {}, body);
  }
  /** `accountingRulesResource.update`. */
  updateRule(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.rules, params, body);
  }
  /** `accountingRulesResource.delete`. */
  deleteRule(params: QueryParams): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.rules, params, {});
  }

  // ----- journal entries -----
  /** `journalEntriesResource.get` (action default `transactionId: '@transactionId'`). */
  journalEntry(params: QueryParams): QuietObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.journalEntries, params, { transactionId: '@transactionId' });
  }
  /** `journalEntriesResource.search`. */
  searchJournalEntries(params: QueryParams): QuietObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.journalEntries, params);
  }
  /** `journalEntriesResource.save([params,] body)`. */
  createJournalEntry(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.journalEntries, params, body);
  }
  /** `journalEntriesResource.reverse(body)`: the transaction id goes in the path (`@transactionId` of the body). */
  reverseJournalEntry(body: { transactionId: string; comments: string }): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.journalEntries, {}, body, { command: 'reverse' });
  }
  /** `paymentTypeResource.getAll`. */
  paymentTypes(): QuietObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.paymentTypes);
  }
  /** `officeOpeningResource.get`. */
  openingBalances(params: QueryParams): QuietObservable<OpeningBalances> {
    return this.rh.get<OpeningBalances>(R.openingBalance, params);
  }
  /** `periodicAccrualAccountingResource.run(body)`. */
  runAccruals(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.runAccruals, {}, body);
  }

  // ----- financial activity mappings -----
  /** `officeToGLAccountMappingResource.getAll`. */
  mappings(): QuietObservable<FinancialActivityMapping[]> {
    return this.rh.get<FinancialActivityMapping[]>(R.mappings);
  }
  /** `officeToGLAccountMappingResource.get` (action default `mappingId: '@mappingId'`). */
  mapping<T = FinancialActivityMapping>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.mappings, params, { mappingId: '@mappingId' });
  }
  /** `officeToGLAccountMappingResource.withTemplate`. */
  mappingWithTemplate(params: QueryParams): QuietObservable<FinancialActivityMappingTemplate> {
    return this.rh.get<FinancialActivityMappingTemplate>(R.mappings, params, { mappingId: '@mappingId', template: 'true' });
  }
  /** `officeToGLAccountMappingResource.create(body)`. */
  createMapping(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.mappings, {}, body);
  }
  /** `officeToGLAccountMappingResource.update`. */
  updateMapping(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.mappings, params, body, { mappingId: '@mappingId' });
  }
  /** `officeToGLAccountMappingResource.delete`. */
  deleteMapping(params: QueryParams): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.mappings, params, {}, { mappingId: '@mappingId' });
  }

  // ----- provisioning -----
  /** `provisioningentries.post(body)`. */
  createProvisioningEntry(body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.provisioningEntries, {}, body);
  }
  /** `provisioningentries.getAll`. */
  provisioningEntries(params: QueryParams): QuietObservable<ProvisioningEntryPage> {
    return this.rh.get<ProvisioningEntryPage>(R.provisioningEntries, params);
  }
  /** `provisioningentries.get`. */
  provisioningEntry(params: QueryParams): QuietObservable<ProvisioningEntry> {
    return this.rh.get<ProvisioningEntry>(R.provisioningEntries, params);
  }
  /** `provisioningentries.createJournals` / `.reCreateProvisioningEntries`. */
  provisioningCommand(command: 'createjournalentry' | 'recreateprovisioningentry', params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.provisioningEntries, params, body, { command });
  }
  /** `provisioningentriesSearch.get`. */
  searchProvisioningEntries(params: QueryParams): QuietObservable<ProvisioningEntryPage> {
    return this.rh.get<ProvisioningEntryPage>(R.provisioningEntriesSearch, params);
  }
  /** `provisioningjournals.get`. */
  provisioningJournals(params: QueryParams): QuietObservable<JournalEntryPage> {
    return this.rh.get<JournalEntryPage>(R.provisioningJournals, params);
  }
  /** `provisioningcategory.getAll`. */
  provisioningCategories(): QuietObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.provisioningCategories);
  }
  /** `loanProductResource.getAllLoanProducts`. */
  loanProducts(): QuietObservable<NamedItem[]> {
    return this.rh.get<NamedItem[]>(R.loanProducts);
  }
}
