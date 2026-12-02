import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditInterestRateChartController, EditInterestRateChartControllerDeps } from './edit-interest-rate-chart.ctrl';

/**
 * `#/editinterestratecharts/:chartId/:productId/:productName/:productType` (S4-R031). Port of `views/products/editinterestratechart.html` + EditInterestRateChartController.
 */
@Component({
  selector: 'mifos-p-editinterestratechart',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editinterestratechart.html',
})
export class EditinterestratechartComponent extends LegacyScreen {
  protected readonly controllerFn = EditInterestRateChartController;
  protected readonly controllerDeps = EditInterestRateChartControllerDeps;
}
