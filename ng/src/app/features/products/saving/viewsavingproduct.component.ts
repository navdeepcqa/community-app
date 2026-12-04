import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { SavingProduct, SavingProductsApi } from './saving-products.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewsavingproduct/:id` (S4-R020), ViewSavingProductController.js. */
@Component({
  selector: 'mifos-p-viewsavingproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewsavingproduct.html',
})
export class ViewsavingproductComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(SavingProductsApi);
  private readonly nav = inject(NavigationService);

  savingproduct: SavingProduct | null = null;
  hasAccounting = false;

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((data) => {
      this.savingproduct = data;
      this.hasAccounting = data.accountingRule?.id == 2;
    });
  }

  scrollto(link: string): void {
    this.nav.scrollTo(link);
  }
}
