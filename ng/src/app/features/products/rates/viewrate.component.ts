import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { Rate, RatesApi } from './rates.api';

/** `#/viewrate/:rateId` (S4-R057), ViewRateController.js. */
@Component({
  selector: 'mifos-p-viewrate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewrate.html',
})
export class ViewrateComponent implements OnInit {
  readonly rateId = input<string | null>(null);
  private readonly api = inject(RatesApi);

  rate: Rate | null = null;

  ngOnInit(): void {
    this.api.get(this.rateId()).subscribe((data) => (this.rate = data));
  }
}
