import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { ExternalServiceProperty, ExternalServicesApi } from './external.api';

/** Route `#/externalservices` (S3-R048). Port of views/administration/externalServices.html + ExternalServicesController.js. */
@Component({
  selector: 'mifos-ext-services',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './ext-services.component.html',
})
export class ExtServicesComponent implements OnInit {
  private readonly api = inject(ExternalServicesApi);
  S3Configs: ExternalServiceProperty[] = [];
  SMTPConfigs: ExternalServiceProperty[] = [];
  notification: ExternalServiceProperty[] = [];

  ngOnInit(): void {
    const keep = (target: ExternalServiceProperty[]) => (data: ExternalServiceProperty[] | null) => {
      for (const item of data ?? []) {
        if (item != null && item.name != null && item.name !== '') {
          item.showEditvalue = true;
          target.push(item);
        }
      }
    };
    this.api.get('S3').subscribe(keep(this.S3Configs));
    this.api.get('SMTP').subscribe((data) => {
      for (const item of data ?? []) {
        if (item.name != '') {
          item.showEditvalue = true;
          this.SMTPConfigs.push(item);
        }
      }
    });
    this.api.get('NOTIFICATION').subscribe(keep(this.notification));
  }
}
