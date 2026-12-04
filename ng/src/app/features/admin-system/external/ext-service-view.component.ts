import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { ExternalServiceProperty, ExternalServicesApi } from './external.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/externalservices/:externalServicesType` (S3-R049). Port of views/administration/viewExternalServicesConfiguration.html + ViewExternalServicesController.js. */
@Component({
  selector: 'mifos-ext-service-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './ext-service-view.component.html',
})
export class ExtServiceViewComponent implements OnInit {
  @Input() externalServicesType?: string;
  private readonly api = inject(ExternalServicesApi);
  private readonly nav = inject(NavigationService);
  Configs: ExternalServiceProperty[] = [];

  ngOnInit(): void {
    this.api.get(this.externalServicesType).subscribe((data) => {
      for (const item of data ?? []) {
        if (item != null && item.name != null && item.name !== '') {
          this.Configs.push(item);
        }
      }
    });
  }

  cancel(): void {
    this.nav.go('/externalservices');
  }
}
