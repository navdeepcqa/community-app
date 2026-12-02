import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { InterestRateChartController, InterestRateChartControllerDeps } from './interest-rate-chart.ctrl';

/**
 * `#/interestratecharts/:productId/:productName/:productType` (S4-R030). Port of `views/products/interestratecharts.html` + InterestRateChartController.
 */
@Component({
  selector: 'mifos-p-interestratecharts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './interestratecharts.html',
})
export class InterestratechartsComponent extends LegacyScreen {
  protected readonly controllerFn = InterestRateChartController;
  protected readonly controllerDeps = InterestRateChartControllerDeps;
}
