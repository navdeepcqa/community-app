import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ProductMixDetail } from './product-mix-detail';

/** `#/viewproductmix/:id` (S4-R039). */
@Component({
  selector: 'mifos-p-viewproductmix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewproductmix.html',
})
export class ViewproductmixComponent extends ProductMixDetail {}
