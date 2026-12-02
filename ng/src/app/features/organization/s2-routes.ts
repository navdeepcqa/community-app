import { Type } from '@angular/core';

export type ScreenLoader = () => Promise<Type<unknown>>;

export interface MigratedRoute {
  /** Appendix A id. */
  id: string;
  /** Path exactly as in app/scripts/routes.js. */
  path: string;
  /** Screen key in S2_SCREENS. */
  screen: string;
  /** Component input name → route parameter name. */
  inputs?: Record<string, string>;
  /** Fixed input values (string literals only). */
  statics?: Record<string, string>;
}

/** Screen key → lazy loader (one chunk per feature folder). */
export const S2_SCREENS: Record<string, ScreenLoader> = {
  'employee-list': () => import('./employees/employee-list.component').then((m) => m.EmployeeListComponent),
  'employee-view': () => import('./employees/employee-view.component').then((m) => m.EmployeeViewComponent),
  'employee-edit': () => import('./employees/employee-edit.component').then((m) => m.EmployeeEditComponent),
  'holiday-list': () => import('./holidays/holiday-list.component').then((m) => m.HolidayListComponent),
  'holiday-view': () => import('./holidays/holiday-view.component').then((m) => m.HolidayViewComponent),
  'holiday-edit': () => import('./holidays/holiday-edit.component').then((m) => m.HolidayEditComponent),
  'payment-type-list': () => import('./settings/payment-types.component').then((m) => m.PaymentTypeListComponent),
  'payment-type-edit': () => import('./settings/payment-types.component').then((m) => m.PaymentTypeEditComponent),
  'working-days': () => import('./settings/org-settings.component').then((m) => m.WorkingDaysComponent),
  'password-preferences': () => import('./settings/org-settings.component').then((m) => m.PasswordPreferencesComponent),
  'currency-config': () => import('./settings/org-settings.component').then((m) => m.CurrencyConfigComponent),
  'manage-funds': () => import('./settings/org-settings.component').then((m) => m.ManageFundsComponent),
  'teller-list': () => import('./cashmgmt/tellers.component').then((m) => m.TellerListComponent),
  'teller-view': () => import('./cashmgmt/tellers.component').then((m) => m.TellerViewComponent),
  'teller-edit': () => import('./cashmgmt/tellers.component').then((m) => m.TellerEditComponent),
  'cashier-list': () => import('./cashmgmt/cashiers.component').then((m) => m.CashierListComponent),
  'cashier-view': () => import('./cashmgmt/cashiers.component').then((m) => m.CashierViewComponent),
  'cashier-edit': () => import('./cashmgmt/cashiers.component').then((m) => m.CashierEditComponent),
  'cashier-transactions': () => import('./cashmgmt/cashiers.component').then((m) => m.CashierTransactionsComponent),
  'cashier-funds': () => import('./cashmgmt/cashiers.component').then((m) => m.CashierFundsComponent),
  'provisioning-list': () => import('./provisioning/provisioning.component').then((m) => m.ProvisioningListComponent),
  'provisioning-view': () => import('./provisioning/provisioning.component').then((m) => m.ProvisioningViewComponent),
  'provisioning-edit': () => import('./provisioning/provisioning.component').then((m) => m.ProvisioningEditComponent),
  'bulk-import-home': () => import('./bulkimport/bulk-import.component').then((m) => m.BulkImportHomeComponent),
  'bulk-import': () => import('./bulkimport/bulk-import.component').then((m) => m.BulkImportComponent),
  'bulk-loan': () => import('./misc/bulk-loan.component').then((m) => m.BulkLoanComponent),
  'sms-campaigns': () => import('./misc/sms-campaigns.component').then((m) => m.SmsCampaignsComponent),
  'sms-campaign-create': () => import('./misc/sms-campaign-edit.component').then((m) => m.SmsCampaignCreateComponent),
  'sms-campaign-edit': () => import('./misc/sms-campaign-edit.component').then((m) => m.SmsCampaignEditComponent),
  'sms-campaign-view': () => import('./misc/sms-campaign-view.component').then((m) => m.SmsCampaignViewComponent),
  'entity-datatable-checks': () => import('./misc/entity-datatable-checks.component').then((m) => m.EntityDatatableChecksComponent),
};

const BULK = [
  ['S2-R037', 'offices'], ['S2-R038', 'clients'], ['S2-R039', 'loanaccounts'], ['S2-R040', 'loanrepayments'],
  ['S2-R041', 'guarantor'], ['S2-R042', 'savingsaccounts'], ['S2-R043', 'savingsaccountstransactions'],
  ['S2-R044', 'recurringdeposits'], ['S2-R045', 'recurringdepositstransactions'], ['S2-R046', 'shareaccounts'],
  ['S2-R047', 'fixeddepositaccounts'], ['S2-R048', 'fixeddeposittransactions'], ['S2-R049', 'coa'],
  ['S2-R050', 'journalentries'], ['S2-R051', 'group'], ['S2-R052', 'centers'], ['S2-R053', 'employees'],
  ['S2-R054', 'users'],
].map(([id, name]) => ({ id, path: '/bulkimport' + name, screen: 'bulk-import', statics: { path: '/bulkimport' + name } }));

export const S2_ROUTES: MigratedRoute[] = [
  { id: 'S2-R002', path: '/employees', screen: 'employee-list' },
  { id: 'S2-R003', path: '/viewemployee/:id', screen: 'employee-view', inputs: { staffId: 'id' } },
  { id: 'S2-R004', path: '/editemployee/:id', screen: 'employee-edit', inputs: { staffId: 'id' } },
  { id: 'S2-R005', path: '/createemployee/', screen: 'employee-edit' },
  { id: 'S2-R007', path: '/holidays', screen: 'holiday-list' },
  { id: 'S2-R008', path: '/createholiday', screen: 'holiday-edit' },
  { id: 'S2-R009', path: '/viewholiday/:id', screen: 'holiday-view', inputs: { holidayId: 'id' } },
  { id: 'S2-R010', path: '/editholiday/:id', screen: 'holiday-edit', inputs: { holidayId: 'id' } },
  { id: 'S2-R001', path: '/currconfig', screen: 'currency-config' },
  { id: 'S2-R006', path: '/managefunds/', screen: 'manage-funds' },
  { id: 'S2-R011', path: '/workingdays', screen: 'working-days' },
  { id: 'S2-R012', path: '/passwordpreferences', screen: 'password-preferences' },
  { id: 'S2-R013', path: '/viewpaymenttype/', screen: 'payment-type-list' },
  { id: 'S2-R014', path: '/createPaymentType/', screen: 'payment-type-edit' },
  { id: 'S2-R015', path: '/editPaymentType/:id', screen: 'payment-type-edit', inputs: { paymentTypeId: 'id' } },
  { id: 'S2-R016', path: '/bulkloan', screen: 'bulk-loan' },
  { id: 'S2-R017', path: '/tellers', screen: 'teller-list' },
  { id: 'S2-R018', path: '/createTeller', screen: 'teller-edit' },
  { id: 'S2-R019', path: '/viewtellers/:id', screen: 'teller-view', inputs: { tellerId: 'id' } },
  { id: 'S2-R020', path: '/tellers/:tellerId/cashiers', screen: 'cashier-list', inputs: { tellerId: 'tellerId' } },
  {
    id: 'S2-R021',
    path: '/tellers/:tellerId/cashiers/:cashierId',
    screen: 'cashier-view',
    inputs: { tellerId: 'tellerId', cashierId: 'cashierId' },
  },
  {
    id: 'S2-R022',
    path: '/tellers/:tellerId/cashiers/:cashierId/txns/:currencyCode',
    screen: 'cashier-transactions',
    inputs: { tellerId: 'tellerId', cashierId: 'cashierId', currency: 'currencyCode' },
  },
  {
    id: 'S2-R023',
    path: '/tellers/:tellerId/cashiers/:cashierId/actions/:action',
    screen: 'cashier-funds',
    inputs: { tellerId: 'tellerId', cashierId: 'cashierId', action: 'action' },
  },
  {
    id: 'S2-R024',
    path: '/tellers/:tellerId/cashiers/:cashierId/settle',
    screen: 'cashier-funds',
    inputs: { tellerId: 'tellerId', cashierId: 'cashierId' },
  },
  { id: 'S2-R025', path: '/tellers/:tellerId/createCashierForTeller', screen: 'cashier-edit', inputs: { tellerId: 'tellerId' } },
  { id: 'S2-R026', path: '/editteller/:id', screen: 'teller-edit', inputs: { tellerId: 'id' } },
  {
    id: 'S2-R027',
    path: '/tellers/:tellerId/editcashier/:id',
    screen: 'cashier-edit',
    inputs: { tellerId: 'tellerId', cashierId: 'id' },
  },
  { id: 'S2-R028', path: '/viewallprovisionings', screen: 'provisioning-list' },
  { id: 'S2-R029', path: '/createprovisioningcriteria', screen: 'provisioning-edit' },
  {
    id: 'S2-R030',
    path: '/viewprovisioningcriteria/:criteriaId',
    screen: 'provisioning-view',
    inputs: { criteriaId: 'criteriaId' },
  },
  {
    id: 'S2-R031',
    path: '/editprovisioningcriteria/:criteriaId',
    screen: 'provisioning-edit',
    inputs: { criteriaId: 'criteriaId' },
  },
  { id: 'S2-R032', path: '/smscampaigns', screen: 'sms-campaigns' },
  { id: 'S2-R033', path: '/createsmscampaign', screen: 'sms-campaign-create' },
  {
    id: 'S2-R034',
    path: '/viewsmscampaign/:campaignId',
    screen: 'sms-campaign-view',
    inputs: { campaignId: 'campaignId' },
  },
  {
    id: 'S2-R035',
    path: '/editsmscampaign/:campaignId',
    screen: 'sms-campaign-edit',
    inputs: { campaignId: 'campaignId' },
  },
  { id: 'S2-R036', path: '/entitydatatablechecks', screen: 'entity-datatable-checks' },
  ...BULK,
  { id: 'S2-R055', path: '/bulkimport', screen: 'bulk-import-home' },
];

/** The AngularJS route template: S1's lazy `<mifos-route>` host with the screen key, route params and input map. */
export function routeTemplate(route: MigratedRoute): string {
  const inputs = JSON.stringify(route.inputs ?? {}).replace(/"/g, "'");
  const statics = JSON.stringify(route.statics ?? {}).replace(/"/g, "'");
  return `<mifos-route [screen]="'${route.screen}'" [params]="routeParams" [inputs]="${inputs}" [statics]="${statics}"></mifos-route>`;
}
