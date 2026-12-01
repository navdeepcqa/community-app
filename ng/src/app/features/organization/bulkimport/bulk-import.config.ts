/**
 * Per-screen settings of the 18 legacy bulk-import screens (views/organization/bulkimport/*.html and their
 * BulkImport*Controller.js), extracted from the legacy code. One generic component renders them all.
 */
export interface BulkImportScreen {
  /** `entityType` for GET /imports. */
  entityType: string;
  /** Path after /fineract-provider/api/v1 for the template download. */
  template: string;
  /** Path after /fineract-provider/api/v1 for the upload (clients appends the legal form type). */
  upload: string;
  /** Where the office (and staff) options come from. */
  offices: 'none' | 'offices' | 'clientTemplate' | 'centerTemplate';
  /** Template resource re-read with the chosen office to refresh the staff list (`null` = no refresh). */
  staffRefresh: 'clients' | 'centers' | null;
  hasStaff: boolean;
  /** Translation key of the office label. */
  officeLabel: string | null;
  /** `queryParams += 'officeId=…'` (no leading `&`) instead of `+= '&officeId=…'`. */
  officeNoAmp: boolean;
  formName: string;
  /** Permission on the template download link. */
  downloadPermission: string;
  anchor: string;
  templateHeading: string;
  /** Clients only: legal form select and the file-name note. */
  clients?: boolean;
}

const S = (
  entityType: string,
  template: string,
  upload: string,
  offices: BulkImportScreen['offices'],
  staffRefresh: BulkImportScreen['staffRefresh'],
  hasStaff: boolean,
  officeLabel: string | null,
  officeNoAmp: boolean,
  formName: string,
  downloadPermission: string,
  anchor: string,
  templateHeading: string,
  clients = false,
): BulkImportScreen => ({
  entityType,
  template,
  upload,
  offices,
  staffRefresh,
  hasStaff,
  officeLabel,
  officeNoAmp,
  formName,
  downloadPermission,
  anchor,
  templateHeading,
  clients,
});

const IN = 'label.input.office';
const AN = 'label.anchor.office';

/** Route path → screen settings. */
export const BULK_IMPORT_SCREENS: Record<string, BulkImportScreen> = {
  '/bulkimportoffices': S('offices', '/offices/downloadtemplate', '/offices/uploadtemplate', 'none', null, false, null, false, 'bulkImportOffices', 'READ_OFFICE', 'label.anchor.importoffices', 'label.input.officetemplate'),
  '/bulkimportclients': S('client', '/clients/downloadtemplate', '/clients/uploadtemplate?legalFormType=', 'clientTemplate', 'centers', true, IN, false, 'bulkImportClients', 'READ_CLIENT', 'label.anchor.importclients', 'label.input.clienttemplate', true),
  '/bulkimportloanaccounts': S('loans', '/loans/downloadtemplate', '/loans/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportLoanAccounts', 'READ_CLIENT', 'label.anchor.importloanaccounts', 'label.input.loanaccounttemplate'),
  '/bulkimportloanrepayments': S('loantransactions', '/loans/repayments/downloadtemplate', '/loans/repayments/uploadtemplate', 'clientTemplate', null, false, AN, true, 'bulkImportLoanRepayment', 'READ_CLIENT', 'label.anchor.importloanrepayments', 'label.input.loanrepaymenttemplate'),
  '/bulkimportguarantor': S('guarantors', '/loans/1/guarantors/downloadtemplate', '/loans/1/guarantors/uploadtemplate', 'offices', null, false, AN, true, 'bulkImportGuarantor', 'READ_CLIENT', 'label.anchor.importguarantor', 'label.input.guarantortemplate'),
  '/bulkimportsavingsaccounts': S('savingsaccount', '/savingsaccounts/downloadtemplate', '/savingsaccounts/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportSavingsAccounts', 'READ_CLIENT', 'label.anchor.importsavingsaccounts', 'label.input.savingsaccountstemplate'),
  '/bulkimportsavingsaccountstransactions': S('savingstransactions', '/savingsaccounts/transactions/downloadtemplate', '/savingsaccounts/transactions/uploadtemplate', 'clientTemplate', null, false, AN, true, 'bulkImportSavingsTransaction', 'READ_CLIENT', 'label.anchor.importsavingstransactions', 'label.input.savingsaccountstransactiontemplate'),
  '/bulkimportrecurringdeposits': S('recurringdeposits', '/recurringdepositaccounts/downloadtemplate', '/recurringdepositaccounts/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportRecurringDeposits', 'READ_CLIENT', 'label.anchor.importrdaccounts', 'label.input.recurringdeposittemplate'),
  '/bulkimportrecurringdepositstransactions': S('recurringdepositstransactions', '/recurringdepositaccounts/transactions/downloadtemplate', '/recurringdepositaccounts/transactions/uploadtemplate', 'clientTemplate', null, false, AN, true, 'bulkImportRecurringDepositTransactions', 'READ_CLIENT', 'label.anchor.importrdtransactions', 'label.input.recurringdeposittransactiontemplate'),
  '/bulkimportshareaccounts': S('shareaccounts', '/accounts/share/downloadtemplate', '/accounts/share/uploadtemplate', 'clientTemplate', null, false, AN, true, 'bulkImportShareAccounts', 'READ_CLIENT', 'label.anchor.importshareaccounts', 'label.input.shareaccountstemplate'),
  '/bulkimportfixeddepositaccounts': S('fixeddepositaccounts', '/fixeddepositaccounts/downloadtemplate', '/fixeddepositaccounts/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportFixedDepositAccounts', 'READ_CLIENT', 'label.anchor.importfdaccounts', 'label.input.fdaccountstemplate'),
  '/bulkimportfixeddeposittransactions': S('fixeddeposittransactions', '/fixeddepositaccounts/transaction/downloadtemplate', '/fixeddepositaccounts/transaction/uploadtemplate', 'offices', null, false, AN, true, 'bulkImportFixedDepositsTransactions', 'READ_CLIENT', 'label.anchor.importfdtransactions', 'label.input.fdtransactionstemplate'),
  '/bulkimportcoa': S('chartofaccounts', '/glaccounts/downloadtemplate', '/glaccounts/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportCOA', 'READ_CLIENT', 'label.anchor.importcoa', 'label.input.chartofaccountstemplate'),
  '/bulkimportjournalentries': S('gljournalentries', '/journalentries/downloadtemplate', '/journalentries/uploadtemplate', 'clientTemplate', null, false, AN, true, 'bulkImportJournalEntries', 'READ_CLIENT', 'label.anchor.importjournalentries', 'label.input.journalentriestemplate'),
  '/bulkimportgroup': S('groups', '/groups/downloadtemplate', '/groups/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportGroup', 'READ_CLIENT', 'label.anchor.importgroups', 'label.input.grouptemplate'),
  '/bulkimportcenters': S('centers', '/centers/downloadtemplate', '/centers/uploadtemplate', 'centerTemplate', 'centers', true, IN, false, 'bulkImportCenters', 'READ_CENTERS', 'label.anchor.importcenters', 'label.input.centertemplate'),
  '/bulkimportemployees': S('staff', '/staff/downloadtemplate', '/staff/uploadtemplate', 'offices', null, false, AN, true, 'bulkImportEmployees', 'READ_CLIENT', 'label.anchor.importemployees', 'label.input.employeetemplate'),
  '/bulkimportusers': S('users', '/users/downloadtemplate', '/users/uploadtemplate', 'clientTemplate', 'clients', true, IN, false, 'bulkImportUsers', 'READ_CLIENT', 'label.anchor.importusers', 'label.input.usertemplate'),
};

/** Links on the `#/bulkimport` landing page, in the baseline's two columns. */
export const BULK_IMPORT_LINKS: { href: string; icon: string; label: string }[][] = [
  [
    { href: '#/bulkimportoffices', icon: 'icon-building', label: 'label.anchor.importoffices' },
    { href: '#/bulkimportusers', icon: 'icon-user-plus', label: 'label.anchor.importusers' },
    { href: '#/bulkimportgroup', icon: 'icon-group', label: 'label.anchor.importgroups' },
    { href: '#/bulkimportloanaccounts', icon: 'icon-money', label: 'label.anchor.importloanaccounts' },
    { href: '#/bulkimportsavingsaccounts', icon: 'icon-money', label: 'label.anchor.importsavingsaccounts' },
    { href: '#/bulkimportfixeddepositaccounts', icon: 'icon-money', label: 'label.anchor.importfdaccounts' },
    { href: '#/bulkimportrecurringdeposits', icon: 'icon-money', label: 'label.anchor.importrdaccounts' },
    { href: '#/bulkimportcoa', icon: 'icon-money', label: 'label.anchor.importcoa' },
    { href: '#/bulkimportshareaccounts', icon: 'icon-arrow-right', label: 'label.anchor.importshareaccounts' },
  ],
  [
    { href: '#/bulkimportemployees', icon: 'icon-android', label: 'label.anchor.employees' },
    { href: '#/bulkimportclients', icon: 'icon-user', label: 'label.anchor.importclients' },
    { href: '#/bulkimportcenters', icon: 'icon-user', label: 'label.anchor.importcenters' },
    { href: '#/bulkimportloanrepayments', icon: 'icon-arrow-right', label: 'label.anchor.importloanrepayments' },
    { href: '#/bulkimportsavingsaccountstransactions', icon: 'icon-arrow-right', label: 'label.anchor.importsavingstransactions' },
    { href: '#/bulkimportfixeddeposittransactions', icon: 'icon-arrow-right', label: 'label.anchor.importfdtransactions' },
    { href: '#/bulkimportrecurringdepositstransactions', icon: 'icon-arrow-right', label: 'label.anchor.importrdtransactions' },
    { href: '#/bulkimportjournalentries', icon: 'icon-arrow-right', label: 'label.anchor.importjournalentries' },
    { href: '#/bulkimportguarantor', icon: 'icon-arrow-right', label: 'label.anchor.importguarantor' },
  ],
];
