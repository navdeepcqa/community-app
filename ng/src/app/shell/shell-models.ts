/** app/scripts/models/Langs.js */
export interface Lang {
  name: string;
  code: string;
}

export const LANGS: Lang[] = [
  { name: 'English', code: 'en' },
  { name: 'Français', code: 'fr' },
  { name: 'Español', code: 'es' },
  { name: 'Português', code: 'pt' },
  { name: 'Čeština', code: 'cs' },
  { name: '中文', code: 'zh_CN' },
  { name: 'हिंदी', code: 'hi' },
  { name: 'ქართული', code: 'ka' },
  { name: 'ພາສາລາວ', code: 'lo' },
  { name: 'tiếng Việt', code: 'vi' },
  { name: 'မြန်မာ', code: 'my_MM' },
  { name: 'ဇော်ဂျီ', code: 'my' },
  { name: 'አማርኛ', code: 'et' },
  { name: 'తెలుగు', code: 'te' },
];

/** app/scripts/models/roleMap.js */
export const ROLE_HOME_PAGES: Record<number, string> = { 1: 'superuser', 2: 'branchmanager', 3: 'funder' };

/** The authentication response / user record a session is built from. */
export interface UserData {
  username?: string;
  userId?: number;
  id?: number;
  userPermissions?: string[];
  permissions?: string[];
  selectedRoles?: { id: number }[];
  roles?: { id: number }[];
  shouldRenewPassword?: boolean;
  base64EncodedAuthenticationKey?: string;
  accessToken?: string;
  [extra: string]: unknown;
}

/** app/scripts/models/LoggedInUser.js */
export class LoggedInUser {
  readonly name: string | undefined;
  readonly userId: number | undefined;
  readonly userPermissions: string[];

  constructor(private readonly data: UserData) {
    this.name = data.username;
    this.userId = data.userId;
    this.userPermissions = data.userPermissions || data.permissions || [];
  }

  /** The dashboard for the user's first role (`default` when the role has none). */
  getHomePageIdentifier(): string {
    const role = (this.data.selectedRoles || this.data.roles || [])[0];
    return role.id in ROLE_HOME_PAGES ? ROLE_HOME_PAGES[role.id] : 'default';
  }
}

/** MainController's `currentSession`: `{}` when signed out, `{user}` when signed in. */
export interface ShellSession {
  user?: LoggedInUser | null;
}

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
  fixedDeposit: 'viewfixeddepositaccount/',
  recurringDepositAccount: '/viewrecurringdepositaccount/',
  shareProduct: '/viewshareproduct/',
  savingsAccount: '/viewsavingaccount/',
  center: '/viewcenter/',
  loanProduct: '/viewloanproduct/',
};

/** scripts/config/UIconfig.json: the white-label login page options the shell reads (the rest is used by screens). */
export interface UiConfig {
  enableUIDisplayConfiguration?: boolean;
  uiDisplayConfigurations?: {
    whiteLabel?: { loginPage?: { hideCommunityDetails?: boolean; releaseDetails?: boolean; companyName?: string } };
    [section: string]: unknown;
  };
}

/** scripts/config/LogoConfig.json entries (per-tenant logos). */
export interface LogoConfig {
  tenantIdentifier?: string;
  logofoldername?: string;
  faviconPath?: string;
  bigLogoPath?: string;
  headerLogoPath?: string;
  largeLogoPath?: string;
}
