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
