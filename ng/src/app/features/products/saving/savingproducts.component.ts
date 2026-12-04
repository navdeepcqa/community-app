import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductNavigation, ProductSearchCriteria } from '../common/product-ui';
import { SavingProduct, SavingProductsApi } from './saving-products.api';

/** `#/savingproducts` (S4-R015), SavingProductController.js: name filter remembered in `searchCriteria.savingP`. */
@Component({
  selector: 'mifos-p-savingproducts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './savingproducts.html',
})
export class SavingproductsComponent implements OnInit {
  private readonly api = inject(SavingProductsApi);
  private readonly nav = inject(ProductNavigation);
  private readonly criteria = inject(ProductSearchCriteria);

  readonly SavingsProductsPerPage = 15;
  page = 1;
  savingproducts: SavingProduct[] | undefined;
  filterText = this.criteria.read('savingP');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.savingproducts = data));
  }

  onFilter(): void {
    this.criteria.save('savingP', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewsavingproduct/' + id);
  }
}
