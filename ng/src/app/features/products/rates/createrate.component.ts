import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { RateForm, RatesApi } from './rates.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/createrate` (S4-R056), CreateRateController.js: only loan rates (`m_loan`); a failed save shows the
 * "rate already exists" message.
 */
@Component({
  selector: 'mifos-p-createrate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createrate.html',
})
export class CreaterateComponent {
  private readonly api = inject(RatesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  readonly rateOptions = [{ id: 'm_loan' }];
  attempted: Record<string, boolean> = {};
  formData: RateForm = {};
  rateError = false;

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.api.create(this.formData).subscribe({
      next: () => this.nav.go('/rates/'),
      error: () => (this.rateError = true),
    });
  }
}
