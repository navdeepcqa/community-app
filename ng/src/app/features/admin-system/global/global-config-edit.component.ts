import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { GlobalConfigApi } from './global.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/configurations/:configId/editconfig` (S3-R042). Port of views/administration/editGlobalConfiguration.html + EditConfigurationController.js. */
@Component({
  selector: 'mifos-global-config-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './global-config-edit.component.html',
})
export class GlobalConfigEditComponent implements OnInit {
  @Input() configId?: string;
  private readonly api = inject(GlobalConfigApi);
  private readonly nav = inject(NavigationService);
  formData: { value?: number; stringValue?: string } = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.get(this.configId).subscribe((data) => (this.formData = { value: data.value, stringValue: data.stringValue }));
  }

  cancel(): void {
    this.nav.go('/global');
  }

  submit(): void {
    this.api.updateValue(this.configId, this.formData).subscribe(() => this.nav.go('/global'));
  }
}
