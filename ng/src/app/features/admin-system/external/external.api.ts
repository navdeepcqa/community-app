import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

/** One configuration property of an external service (S3, SMTP, SMS, NOTIFICATION). */
export interface ExternalServiceProperty {
  name: string;
  value: string;
  /** Screen state of the overview page. */
  showEditvalue?: boolean;
}

/** `/externalservice/:type` (legacy `externalServicesResource`, `externalServicesS3Resource`, `…SMTPResource`, `…NotificationResource`). */
@Injectable({ providedIn: 'root' })
export class ExternalServicesApi {
  private readonly http = inject(ApiHttp);

  get(type: string | undefined): QuietObservable<ExternalServiceProperty[]> {
    return this.http.get<ExternalServiceProperty[]>(['externalservice', type]);
  }

  update(type: string | undefined, body: Record<string, string>): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['externalservice', type], body);
  }
}
