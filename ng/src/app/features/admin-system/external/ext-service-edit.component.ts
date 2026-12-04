import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { ExternalServicesApi } from './external.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/externalservices/:externalServicesType/editconfig` (S3-R050). Port of views/administration/editExternalServicesConfiguration.html + EditExternalServicesConfigurationController.js. */
@Component({
  selector: 'mifos-ext-service-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './ext-service-edit.component.html',
})
export class ExtServiceEditComponent implements OnInit {
  @Input() externalServicesType?: string;
  private readonly api = inject(ExternalServicesApi);
  private readonly nav = inject(NavigationService);
  /** Property name → value (the request body). */
  formData: Record<string, string> = {};
  names: string[] = [];
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    const nvObject: Record<string, string> = {};
    this.api.get(this.externalServicesType).subscribe((data) => {
      for (const item of data ?? []) {
        if (item != null && item.name != null && item.name !== '') {
          nvObject[item.name] = item.value;
          this.names.push(item.name);
        }
      }
      this.formData = nvObject;
    });
  }

  cancel(): void {
    this.nav.go('/externalservices/' + this.externalServicesType);
  }

  submit(): void {
    this.api.update(this.externalServicesType, this.formData).subscribe(() => this.nav.go('/externalservices'));
  }
}
