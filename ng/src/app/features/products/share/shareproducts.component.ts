import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ShareProductPage, ShareProductsApi } from './share-products.api';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';

/**
 * `#/shareproducts` (S4-R016), ShareProductController.js: the name filter shares the `searchCriteria.savingP` key with
 * the savings product list, as in the original.
 */
@Component({
  selector: 'mifos-p-shareproducts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './shareproducts.html',
})
export class ShareproductsComponent implements OnInit {
  private readonly api = inject(ShareProductsApi);
  private readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);

  readonly ShareProductsPerPage = 15;
  page = 1;
  shareproducts: ShareProductPage | null = null;
  filterText = this.criteria.read('savingP');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.shareproducts = data));
  }

  onFilter(): void {
    this.criteria.write('savingP', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewshareproduct/' + id);
  }
}
