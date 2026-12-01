import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewShareProductDividendController, ViewShareProductDividendControllerDeps } from './view-share-product-dividend.ctrl';

/**
 * `#/dividends/:productId/dividend/:dividendId/:status` (S4-R052). Port of `views/products/viewdividends.html` + ViewShareProductDividendController.
 */
@Component({
  selector: 'mifos-p-viewdividends',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewdividends.html',
})
export class ViewdividendsComponent extends LegacyScreen {
  protected readonly controllerFn = ViewShareProductDividendController;
  protected readonly controllerDeps = ViewShareProductDividendControllerDeps;
}
