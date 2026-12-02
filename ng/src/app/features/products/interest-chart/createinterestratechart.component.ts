import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateInterestRateChartController, CreateInterestRateChartControllerDeps } from './create-interest-rate-chart.ctrl';

/**
 * `#/createinterestratechart/:productId/:productName/:productType` (S4-R029). Port of `views/products/createinterestratechart.html` + CreateInterestRateChartController.
 */
@Component({
  selector: 'mifos-p-createinterestratechart',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createinterestratechart.html',
})
export class CreateinterestratechartComponent extends LegacyScreen {
  protected readonly controllerFn = CreateInterestRateChartController;
  protected readonly controllerDeps = CreateInterestRateChartControllerDeps;
}
