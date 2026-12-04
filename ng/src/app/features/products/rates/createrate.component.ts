import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductFormat, ProductNavigation, ngOptionsCompare } from '../common/product-ui';
import { RateForm, RatesApi } from './rates.api';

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
  private readonly nav = inject(ProductNavigation);
  private readonly fmt = inject(ProductFormat);

  readonly cmp = ngOptionsCompare;
  readonly rateOptions = [{ id: 'm_loan' }];
  attempted: Record<string, boolean> = {};
  formData: RateForm = {};
  rateError = false;

  submit(): void {
    this.formData.locale = this.fmt.locale();
    this.api.create(this.formData).subscribe({
      next: () => this.nav.go('/rates/'),
      error: () => (this.rateError = true),
    });
  }
}
