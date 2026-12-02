import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservices/:externalServicesType` (S3-R049). Port of views/administration/viewExternalServicesConfiguration.html + ViewExternalServicesController.js. */
@Component({
  selector: 'mifos-ext-service-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './ext-service-view.component.html',
})
export class ExtServiceViewComponent extends LegacyScreen implements OnInit {
  @Input() externalServicesType?: string;
  Configs: Any[] = [];

  ngOnInit(): void {
    this.resourceFactory.externalServicesResource.get({ id: this.externalServicesType }).subscribe((data: Any) => {
      for (const item of data ?? []) {
        if (item != null && item.name != null && item.name !== '') {
          this.Configs.push(item);
        }
      }
    });
  }

  cancel(): void {
    this.location.path('/externalservices');
  }
}
