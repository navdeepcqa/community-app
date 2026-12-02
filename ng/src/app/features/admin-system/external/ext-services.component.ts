import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservices` (S3-R048). Port of views/administration/externalServices.html + ExternalServicesController.js. */
@Component({
  selector: 'mifos-ext-services',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './ext-services.component.html',
})
export class ExtServicesComponent extends LegacyScreen implements OnInit {
  S3Configs: Any[] = [];
  SMTPConfigs: Any[] = [];
  notification: Any[] = [];

  ngOnInit(): void {
    const keep = (target: Any[]) => (data: Any) => {
      for (const item of data ?? []) {
        if (item != null && item.name != null && item.name !== '') {
          item.showEditvalue = true;
          target.push(item);
        }
      }
    };
    this.resourceFactory.externalServicesS3Resource.get().subscribe(keep(this.S3Configs));
    this.resourceFactory.externalServicesSMTPResource.get().subscribe((data: Any) => {
      for (const item of data ?? []) {
        if (item.name != '') {
          item.showEditvalue = true;
          this.SMTPConfigs.push(item);
        }
      }
    });
    this.resourceFactory.externalServicesNotificationResource.get().subscribe(keep(this.notification));
  }
}
