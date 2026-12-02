import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { apiInterceptor } from '../core/api.interceptor';
import { LanguageSyncService, LegacyFilesTranslateLoader } from '../core/i18n';
import { OfficesApi } from './offices/offices.api';
import { ResourceFactory } from '../core/resource-factory.service';
import { S2_PROVIDERS } from './organization/s2-providers';
import { S5_PROVIDERS } from './clients/s5-providers';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

/**
 * Providers for the migrated screens. They are created the first time a migrated screen opens (lazy-route.component.ts),
 * so HttpClient, ngx-translate and the screens' services are not part of the start-up bundle.
 */
export function featureProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(withInterceptors([apiInterceptor])),
    provideTranslateService({ loader: provideTranslateLoader(LegacyFilesTranslateLoader), fallbackLang: 'en' }),
    LanguageSyncService,
    OfficesApi,
    ResourceFactory,
    ApiService,
    AuthService,
    ...S2_PROVIDERS,
    ...S5_PROVIDERS,
  ];
}
