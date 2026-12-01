import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ShareProductDividendController, ShareProductDividendControllerDeps } from './share-product-dividend.ctrl';

/**
 * `#/dividends/:productId/` (S4-R051). Port of `views/products/dividendlisting.html` + ShareProductDividendController.
 */
@Component({
  selector: 'mifos-p-dividendlisting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './dividendlisting.html',
})
export class DividendlistingComponent extends LegacyScreen {
  protected readonly controllerFn = ShareProductDividendController;
  protected readonly controllerDeps = ShareProductDividendControllerDeps;
}
