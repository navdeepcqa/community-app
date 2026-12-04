import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ShareProduct } from './share-product.model';
import { ShareProductsApi } from './share-products.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewshareproduct/:id` (S4-R019), ViewShareProductController.js. */
@Component({
  selector: 'mifos-p-viewshareproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewshareproduct.html',
})
export class ViewshareproductComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(ShareProductsApi);
  private readonly nav = inject(NavigationService);

  shareproduct: ShareProduct | null = null;
  hasAccounting = false;

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((data) => {
      this.shareproduct = data;
      this.hasAccounting = data.accountingRule?.id == 2;
    });
  }

  scrollto(link: string): void {
    this.nav.scrollTo(link);
  }
}
