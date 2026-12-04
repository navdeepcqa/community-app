import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { CodesApi } from './codes.api';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/addcode` (S3-R021). Port of views/system/addcode.html + AddCodeController.js. */
@Component({
  selector: 'mifos-code-add',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './code-add.component.html',
})
export class CodeAddComponent {
  private readonly api = inject(CodesApi);
  private readonly nav = inject(NavigationService);
  formData: { name?: string } = {};
  errorDetails: unknown[] | undefined = undefined;

  submit(): void {
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewcode/' + data.resourceId));
  }
}
