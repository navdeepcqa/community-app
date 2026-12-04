import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChartScreen } from './chart-screen';
import { InterestChart, incentivesForView, optionValue } from './deposit-chart';

/** `#/interestratecharts/:productId/:productName/:productType` (S4-R030), InterestRateChartController.js. */
@Component({
  selector: 'mifos-p-interestratecharts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './interestratecharts.html',
})
export class InterestratechartsComponent extends ChartScreen implements OnInit {
  @ViewChild('incentive') private incentiveTemplate?: TemplateRef<unknown>;

  readonly optionValue = optionValue;
  charts: InterestChart[] = [];

  ngOnInit(): void {
    this.api.charts(this.productId()).subscribe((data) => (this.charts = data));
  }

  /** The incentives dialog of slab `index` of chart `parent` (the template passes the slab index for both). */
  incentives(index: number, parent: number): void {
    const slab = this.charts[parent]?.chartSlabs?.[index];
    if (!this.incentiveTemplate || !slab) {
      return;
    }
    const ref = this.dialogs.open(this.incentiveTemplate, { chartSlab: incentivesForView(slab), cancel: () => ref.dismiss('cancel') });
  }
}
