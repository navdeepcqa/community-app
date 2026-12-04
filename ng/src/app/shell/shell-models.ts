export { LANGS } from '../core/locale.service';
export type { Lang } from '../core/locale.service';
export { LoggedInUser, ROLE_HOME_PAGES } from '../core/session.models';
export type { ShellSession, UserData } from '../core/session.models';

/** The global search scopes (label key and the `resource` query value). */
export interface SearchScope {
  name: string;
  value: string;
}

export const SEARCH_SCOPES: SearchScope[] = [
  { name: 'label.search.scope.all', value: 'clients,clientIdentifiers,groups,savings,shares,loans' },
  { name: 'label.search.scope.clients.and.clientIdentifiers', value: 'clients,clientIdentifiers' },
  { name: 'label.search.scope.groups.and.centers', value: 'groups' },
  { name: 'label.search.scope.savings', value: 'savings' },
  { name: 'label.input.adhoc.search.loans', value: 'loans' },
  { name: 'label.search.scope.shares', value: 'shares' },
];

/** A notification of the bell menu. */
export interface ShellNotification {
  id?: number;
  objectType?: string;
  objectId?: number;
  content?: string;
  createdAt?: string;
  isRead?: boolean;
}

/** Where a notification's object opens (NotificationsController `objTypeUrlMap`). */
export const NOTIFICATION_TARGETS: Record<string, string> = {
  client: '/viewclient/',
  group: '/viewgroup/',
  loan: '/viewloanaccount/',
  shareAccount: '/viewshareaccount/',
  fixedDeposit: '/viewfixeddepositaccount/',
  recurringDepositAccount: '/viewrecurringdepositaccount/',
  shareProduct: '/viewshareproduct/',
  savingsAccount: '/viewsavingaccount/',
  center: '/viewcenter/',
  loanProduct: '/viewloanproduct/',
};

export type { UiConfig } from '../core/ui-config.service';

/** scripts/config/LogoConfig.json entries (per-tenant logos). */
export interface LogoConfig {
  tenantIdentifier?: string;
  logofoldername?: string;
  faviconPath?: string;
  bigLogoPath?: string;
  headerLogoPath?: string;
  largeLogoPath?: string;
}
