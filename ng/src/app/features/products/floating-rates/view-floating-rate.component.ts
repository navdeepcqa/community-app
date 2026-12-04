import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { FloatingRatesApi, RatePeriod } from './floating-rates.api';

/** `#/viewfloatingrate/:floatingRateId` (S4-R013), ViewFloatingRateController.js. */
@Component({
  selector: 'mifos-p-view-floating-rate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './view-floating-rate.html',
})
export class ViewFloatingRateComponent implements OnInit {
  readonly floatingRateId = input<string | null>(null);
  private readonly api = inject(FloatingRatesApi);

  id: number | undefined;
  name: string | undefined;
  isBaseLendingRate: boolean | undefined;
  isActive: boolean | undefined;
  createdBy: string | undefined;
  ratePeriods: RatePeriod[] | undefined;

  ngOnInit(): void {
    this.api.get(this.floatingRateId()).subscribe((data) => {
      this.id = data.id;
      this.name = data.name;
      this.isBaseLendingRate = data.isBaseLendingRate;
      this.isActive = data.isActive;
      this.createdBy = data.createdBy;
      this.ratePeriods = data.ratePeriods;
    });
  }
}
