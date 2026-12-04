import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ProductMixDetail } from './product-mix-detail';

/** `#/editproductmix/:id` (S4-R040). */
@Component({
  selector: 'mifos-p-editproductmix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editproductmix.html',
})
export class EditproductmixComponent extends ProductMixDetail {}
