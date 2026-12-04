import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { FloatingRateForm, FloatingRatesApi } from './floating-rates.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/**
 * `#/editfloatingrate/:floatingRateId` (S4-R014), EditFloatingRateController.js: only future rate periods are shown and
 * sent back (without their audit fields).
 */
@Component({
  selector: 'mifos-p-edit-floating-rate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './edit-floating-rate.html',
})
export class EditFloatingRateComponent implements OnInit {
  readonly floatingRateId = input<string | null>(null);
  private readonly api = inject(FloatingRatesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  attempted: Record<string, boolean> = {};
  visitValidation = false;
  formData: FloatingRateForm = { ratePeriods: [] };

  ngOnInit(): void {
    this.api.get(this.floatingRateId()).subscribe((data) => {
      this.formData.name = data.name;
      this.formData.isBaseLendingRate = data.isBaseLendingRate;
      this.formData.isActive = data.isActive;
      const periods = data.ratePeriods ?? [];
      for (const period of periods) {
        period.fromDate = new Date(period.fromDate as string);
      }
      this.formData.ratePeriods = periods.filter((p) => (p.fromDate as Date).getTime() > Date.now());
    });
  }

  addRatePeriod(): void {
    this.formData.ratePeriods.push({});
  }

  deleteRatePeriod(index: number): void {
    this.formData.ratePeriods.splice(index, 1);
  }

  submit(): void {
    for (const period of this.formData.ratePeriods) {
      delete period.id;
      delete period.isActive;
      delete period.createdBy;
      delete period.createdOn;
      delete period.modifiedBy;
      delete period.modifiedOn;
      period.locale = this.fmt.localeCode;
      period.dateFormat = this.fmt.dateFormat;
      period.fromDate = this.fmt.date(period.fromDate);
    }
    this.api.update(this.floatingRateId(), this.formData).subscribe((data) => this.nav.go('/viewfloatingrate/' + data.resourceId));
  }
}
