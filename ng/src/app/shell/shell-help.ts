/**
 * MainController.helpf: the documentation page per screen address (`[page, address]`, in the controller's order;
 * entries 5 and 10 are never matched by address).
 */
export const HELP_PAGES: [string, string][] = [
  ['https://mifosforge.jira.com/wiki/display/docs/User+Setup', '/users/'],
  ['https://mifosforge.jira.com/wiki/display/docs/Organization', '/organization'],
  ['https://mifosforge.jira.com/wiki/display/docs/System', '/system'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=products&startIndex=0&where=docs', '/products'],
  ['https://mifosforge.jira.com/wiki/pages/viewpage.action?pageId=67141762', '/templates'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=report&startIndex=0&where=docs', ''],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=accounting&startIndex=0&where=docs', '/accounting'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Clients', '/clients'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Groups', '/groups'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Centers', '/centers'],
  ['https://mifosforge.jira.com/wiki/display/docs/User+Manual', ''],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Offices', '/offices'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Holidays', '/holidays'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Employees', '/employees'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Funds', '/managefunds/'],
  ['https://mifosforge.jira.com/wiki/display/docs/Bulk+Loan+Reassignment', '/bulkloan'],
  ['https://mifosforge.jira.com/wiki/display/docs/Currency+Configuration', '/currconfig'],
  ['https://mifosforge.jira.com/wiki/display/docs/Standing+Instructions+History', '/standinginstructions/history'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Data+Tables', '/datatables'],
  ['https://mifosforge.jira.com/wiki/pages/viewpage.action?pageId=67895350', '/codes'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Roles+and+Permissions', '/admin/roles'],
  ['https://mifosforge.jira.com/wiki/display/docs/Maker-Checker', '/admin/viewmctasks'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Hooks', '/hooks'],
  ['https://mifosforge.jira.com/wiki/display/docs/Audit+Trails', '/audit'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Reports', '/reports'],
  ['https://mifosforge.jira.com/wiki/display/docs/Manage+Scheduler+Jobs', '/jobs'],
  ['https://mifosforge.jira.com/wiki/display/docs/Global+Configuration', '/global'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=account%20number%20preferences&startIndex=0&where=docs', '/accountnumberpreferences'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=loan%20products&startIndex=0&where=docs', '/loanproducts'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=saving%20products&startIndex=0&where=docs', '/savingproducts'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=charges&startIndex=0&where=docs', '/charges'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=products%20mix&startIndex=0&where=docs', '/productmix'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=fixed%20deposit%20products&startIndex=0&where=docs', '/fixeddepositproducts'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=recurring%20deposit%20products&startIndex=0&where=docs', '/recurringdepositproducts'],
  ['https://mifosforge.jira.com/wiki/pages/viewpage.action?pageId=67895308', '/freqposting'],
  ['https://mifosforge.jira.com/wiki/display/docs/Add+Journal+Entries', '/journalentry'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=search%20journal%20entries&startIndex=0&where=docs', '/searchtransaction'],
  ['https://mifosforge.jira.com/wiki/dosearchsite.action?queryString=accounts%20linked&startIndex=0&where=docs', '/financialactivityaccountmappings'],
  ['https://mifosforge.jira.com/wiki/display/docs/Chart+of+Accounts+and+General+Ledger+Setup', '/accounting_coa'],
  ['https://mifosforge.jira.com/wiki/display/docs/Closing+Entries', '/accounts_closure'],
  ['https://mifosforge.jira.com/wiki/pages/viewpage.action?pageId=67895308', '/accounting_rules'],
  ['https://mifosforge.jira.com/wiki/display/docs/Accruals', '/run_periodic_accrual'],
];

/** Report addresses open the report documentation search (HELP_PAGES[5]). */
export const HELP_REPORT_PATHS = ['/reports/all', '/reports/clients', '/reports/loans', '/reports/savings', '/reports/funds', '/reports/accounting', '/xbrl'];

/** Any other address: the user manual start page. */
export const USER_MANUAL = HELP_PAGES[10][0];
