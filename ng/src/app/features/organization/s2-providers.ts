import { Provider } from '@angular/core';
import { CashMgmtApi } from './cashmgmt/cashmgmt.api';
import { EmployeesApi } from './employees/employees.api';
import { HolidaysApi } from './holidays/holidays.api';
import { OrgLookupsApi } from './org-lookups.api';
import { ProvisioningApi } from './provisioning/provisioning.api';
import { SettingsApi } from './settings/settings.api';

/**
 * Screen services of slice S2 (Organization). They need HttpClient, which lives in the lazily created feature
 * injector (features/feature-providers.ts), so they are provided there rather than in the root injector.
 */
export const S2_PROVIDERS: Provider[] = [CashMgmtApi, EmployeesApi, HolidaysApi, OrgLookupsApi, ProvisioningApi, SettingsApi];
