import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/externalservices/:externalServicesType/editconfig` (S3-R050). Port of views/administration/editExternalServicesConfiguration.html + EditExternalServicesConfigurationController.js. */
@Component({
  selector: 'mifos-ext-service-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './ext-service-edit.component.html',
})
export class ExtServiceEditComponent extends LegacyScreen implements OnInit {
  @Input() externalServicesType?: string;
  formData: Any = [];
  names: Any[] = [];

  ngOnInit(): void {
    const nvObject: Any = {};
    this.resourceFactory.externalServicesResource.get({ id: this.externalServicesType }).subscribe((data: Any) => {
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
    this.location.path('/externalservices/' + this.externalServicesType);
  }

  submit(): void {
    this.resourceFactory.externalServicesResource
      .put({ id: this.externalServicesType }, this.formData)
      .subscribe(() => this.location.path('/externalservices'));
  }
}
