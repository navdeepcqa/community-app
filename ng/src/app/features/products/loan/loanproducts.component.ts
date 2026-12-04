import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductNavigation, ProductSearchCriteria } from '../common/product-ui';
import { LoanProductsApi } from './loan-products.api';
import { LoanProduct } from './loan-product.model';

/** `#/loanproducts` (S4-R006), LoanProductController.js: name filter remembered in `searchCriteria.loanP`. */
@Component({
  selector: 'mifos-p-loanproducts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './loanproducts.html',
})
export class LoanproductsComponent implements OnInit {
  private readonly api = inject(LoanProductsApi);
  private readonly nav = inject(ProductNavigation);
  private readonly criteria = inject(ProductSearchCriteria);

  readonly LoanProductsPerPage = 15;
  page = 1;
  loanproducts: LoanProduct[] | undefined;
  filterText = this.criteria.read('loanP');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.loanproducts = data));
  }

  onFilter(): void {
    this.criteria.save('loanP', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewloanproduct/' + id);
  }
}
