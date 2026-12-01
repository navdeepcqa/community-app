import { MigratedRoute, ScreenLoader } from '../organization/s2-routes';

/** Slice S8 (Accounting): screen key → lazy loader (one chunk per screen). Generated from appendix A; see build-s8.md. */
export const S8_SCREENS: Record<string, ScreenLoader> = {
  'a-accounting': () => import('./home/accounting.component').then((m) => m.AccountingComponent),
  'a-accounting-coa': () => import('./gl-accounts/accounting-coa.component').then((m) => m.AccountingCoaComponent),
  'a-createglaccounting': () => import('./gl-accounts/createglaccounting.component').then((m) => m.CreateglaccountingComponent),
  'a-viewglaccounting': () => import('./gl-accounts/viewglaccounting.component').then((m) => m.ViewglaccountingComponent),
  'a-editglaccounting': () => import('./gl-accounts/editglaccounting.component').then((m) => m.EditglaccountingComponent),
  'a-freqposting': () => import('./journal/freqposting.component').then((m) => m.FreqpostingComponent),
  'a-view-transactions': () => import('./journal/view-transactions.component').then((m) => m.ViewTransactionsComponent),
  'a-journalentry-posting': () => import('./journal/journalentry-posting.component').then((m) => m.JournalentryPostingComponent),
  'a-search-transaction': () => import('./journal/search-transaction.component').then((m) => m.SearchTransactionComponent),
  'a-accounts-closure': () => import('./closures/accounts-closure.component').then((m) => m.AccountsClosureComponent),
  'a-view-close-accounting': () => import('./closures/view-close-accounting.component').then((m) => m.ViewCloseAccountingComponent),
  'a-accounting-rules': () => import('./rules/accounting-rules.component').then((m) => m.AccountingRulesComponent),
  'a-view-acc-rule': () => import('./rules/view-acc-rule.component').then((m) => m.ViewAccRuleComponent),
  'a-add-acc-rule': () => import('./rules/add-acc-rule.component').then((m) => m.AddAccRuleComponent),
  'a-edit-acc-rule': () => import('./rules/edit-acc-rule.component').then((m) => m.EditAccRuleComponent),
  'a-periodic-accrual-accounting': () => import('./journal/periodic-accrual-accounting.component').then((m) => m.PeriodicAccrualAccountingComponent),
  'a-openingbalances': () => import('./journal/openingbalances.component').then((m) => m.OpeningbalancesComponent),
  'a-provisioning-entries': () => import('./provisioning/provisioning-entries.component').then((m) => m.ProvisioningEntriesComponent),
  'a-create-provisioning-entries': () => import('./provisioning/create-provisioning-entries.component').then((m) => m.CreateProvisioningEntriesComponent),
  'a-view-provisioning-entry': () => import('./provisioning/view-provisioning-entry.component').then((m) => m.ViewProvisioningEntryComponent),
  'a-view-provisioning-journal-entries': () => import('./provisioning/view-provisioning-journal-entries.component').then((m) => m.ViewProvisioningJournalEntriesComponent),
  'a-createclosure': () => import('./closures/createclosure.component').then((m) => m.CreateclosureComponent),
  'a-edit-financial-activity-mapping': () => import('./financial-mappings/edit-financial-activity-mapping.component').then((m) => m.EditFinancialActivityMappingComponent),
  'a-view-financial-activity': () => import('./financial-mappings/view-financial-activity.component').then((m) => m.ViewFinancialActivityComponent),
  'a-financial-accounting-mapping': () => import('./financial-mappings/financial-accounting-mapping.component').then((m) => m.FinancialAccountingMappingComponent),
  'a-add-financial-accounting-mapping': () => import('./financial-mappings/add-financial-accounting-mapping.component').then((m) => m.AddFinancialAccountingMappingComponent),
};

/** S8 routes (appendix A S8-R001..R026) re-pointed at S1's lazy `<mifos-route>` host. */
export const S8_ROUTES: MigratedRoute[] = [
  { id: 'S8-R001', path: '/accounting', screen: 'a-accounting', inputs: { routeParams: '*' } },
  { id: 'S8-R002', path: '/accounting_coa', screen: 'a-accounting-coa', inputs: { routeParams: '*' } },
  { id: 'S8-R003', path: '/createglaccount', screen: 'a-createglaccounting', inputs: { routeParams: '*' } },
  { id: 'S8-R004', path: '/viewglaccount/:id', screen: 'a-viewglaccounting', inputs: { routeParams: '*' } },
  { id: 'S8-R005', path: '/editglaccount/:id', screen: 'a-editglaccounting', inputs: { routeParams: '*' } },
  { id: 'S8-R006', path: '/freqposting', screen: 'a-freqposting', inputs: { routeParams: '*' } },
  { id: 'S8-R007', path: '/viewtransactions/:transactionId', screen: 'a-view-transactions', inputs: { routeParams: '*' } },
  { id: 'S8-R008', path: '/journalentry', screen: 'a-journalentry-posting', inputs: { routeParams: '*' } },
  { id: 'S8-R009', path: '/searchtransaction', screen: 'a-search-transaction', inputs: { routeParams: '*' } },
  { id: 'S8-R010', path: '/accounts_closure', screen: 'a-accounts-closure', inputs: { routeParams: '*' } },
  { id: 'S8-R011', path: '/view_close_accounting/:id', screen: 'a-view-close-accounting', inputs: { routeParams: '*' } },
  { id: 'S8-R012', path: '/accounting_rules', screen: 'a-accounting-rules', inputs: { routeParams: '*' } },
  { id: 'S8-R013', path: '/viewaccrule/:id', screen: 'a-view-acc-rule', inputs: { routeParams: '*' } },
  { id: 'S8-R014', path: '/add_accrule', screen: 'a-add-acc-rule', inputs: { routeParams: '*' } },
  { id: 'S8-R015', path: '/editaccrule/:id', screen: 'a-edit-acc-rule', inputs: { routeParams: '*' } },
  { id: 'S8-R016', path: '/run_periodic_accrual', screen: 'a-periodic-accrual-accounting', inputs: { routeParams: '*' } },
  { id: 'S8-R017', path: '/openingbalances', screen: 'a-openingbalances', inputs: { routeParams: '*' } },
  { id: 'S8-R018', path: '/viewprovisioningentries', screen: 'a-provisioning-entries', inputs: { routeParams: '*' } },
  { id: 'S8-R019', path: '/createprovisioningentries', screen: 'a-create-provisioning-entries', inputs: { routeParams: '*' } },
  { id: 'S8-R020', path: '/viewprovisioningentry/:entryId', screen: 'a-view-provisioning-entry', inputs: { routeParams: '*' } },
  { id: 'S8-R021', path: '/viewprovisioningjournalentry/:entryId', screen: 'a-view-provisioning-journal-entries', inputs: { routeParams: '*' } },
  { id: 'S8-R022', path: '/createclosure', screen: 'a-createclosure', inputs: { routeParams: '*' } },
  { id: 'S8-R023', path: '/editfinancialactivitymapping/:mappingId', screen: 'a-edit-financial-activity-mapping', inputs: { routeParams: '*' } },
  { id: 'S8-R024', path: '/viewfinancialactivitymapping/:mappingId', screen: 'a-view-financial-activity', inputs: { routeParams: '*' } },
  { id: 'S8-R025', path: '/financialactivityaccountmappings', screen: 'a-financial-accounting-mapping', inputs: { routeParams: '*' } },
  { id: 'S8-R026', path: '/addfinancialmapping', screen: 'a-add-financial-accounting-mapping', inputs: { routeParams: '*' } },
];

/**
 * Appendix A routes whose legacy view file does not exist (dead links in the original app). On the baseline, opening
 * them fails to load the template and ngRoute keeps the previous page on screen; leaving the legacy route definition
 * in place keeps exactly that behaviour, so there is no screen to migrate. They are removed with AngularJS in S10.
 */
export const S8_DEAD_ROUTES: { id: string; path: string; view: string }[] = [

];
