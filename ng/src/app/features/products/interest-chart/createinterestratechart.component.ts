import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChartForm } from './chart-form';

/** `#/createinterestratechart/:productId/:productName/:productType` (S4-R029), CreateInterestRateChartController.js. */
@Component({
  selector: 'mifos-p-createinterestratechart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createinterestratechart.html',
})
export class CreateinterestratechartComponent extends ChartForm implements OnInit {
  ngOnInit(): void {
    this.editor = this.createEditor({
      firstPeriodType: () => '',
      idKey: 'none',
      productId: this.productId(),
      dropEmptyChartFields: true,
      editIncentives: false,
    });
    this.api.chartTemplate().subscribe((data) => {
      this.editor.chart = data;
      data.chartSlabs = [];
      this.editor.fromDate.date = new Date();
    });
  }
}
