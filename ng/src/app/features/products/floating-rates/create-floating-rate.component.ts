import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { FloatingRateForm, FloatingRatesApi } from './floating-rates.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/** `#/createfloatingrate` (S4-R012), CreateFloatingRateController.js. */
@Component({
  selector: 'mifos-p-create-floating-rate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './create-floating-rate.html',
})
export class CreateFloatingRateComponent {
  private readonly api = inject(FloatingRatesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  attempted: Record<string, boolean> = {};
  visitValidation = false;
  formData: FloatingRateForm = { ratePeriods: [], isBaseLendingRate: false, isActive: false };

  addRatePeriod(): void {
    this.formData.ratePeriods.push({});
  }

  deleteRatePeriod(index: number): void {
    this.formData.ratePeriods.splice(index, 1);
  }

  submit(): void {
    for (const period of this.formData.ratePeriods) {
      period.locale = this.fmt.localeCode;
      period.dateFormat = this.fmt.dateFormat;
      period.fromDate = this.fmt.date(period.fromDate);
    }
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewfloatingrate/' + data.resourceId));
  }
}
