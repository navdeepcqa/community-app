import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/configurations/:configId/editconfig` (S3-R042). Port of views/administration/editGlobalConfiguration.html + EditConfigurationController.js. */
@Component({
  selector: 'mifos-global-config-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './global-config-edit.component.html',
})
export class GlobalConfigEditComponent extends LegacyScreen implements OnInit {
  @Input() configId?: string;
  formData: Any;

  ngOnInit(): void {
    this.resourceFactory.configurationResource.get({ id: this.configId }).subscribe((data: Any) => {
      this.formData = { value: data.value, stringValue: data.stringValue };
    });
  }

  cancel(): void {
    this.location.path('/global');
  }

  submit(): void {
    this.resourceFactory.configurationResource
      .update({ resourceType: 'configurations', id: this.configId }, this.formData)
      .subscribe(() => this.location.path('/global'));
  }
}
