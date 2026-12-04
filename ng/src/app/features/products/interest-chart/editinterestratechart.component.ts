import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChartForm } from './chart-form';

/**
 * `#/editinterestratecharts/:chartId/:productId/:productName/:productType` (S4-R031), EditInterestRateChartController.js.
 */
@Component({
  selector: 'mifos-p-editinterestratechart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editinterestratechart.html',
})
export class EditinterestratechartComponent extends ChartForm implements OnInit {
  readonly chartId = input<string | null>(null);

  ngOnInit(): void {
    this.editor = this.createEditor({
      firstPeriodType: () => '',
      idKey: 'afterName',
      dropEmptyChartFields: false,
      editIncentives: true,
      initIncentivesOnOpen: true,
    });
    this.api.chart(this.chartId(), this.productId()).subscribe((data) => this.editor.loadChart(data));
  }
}
