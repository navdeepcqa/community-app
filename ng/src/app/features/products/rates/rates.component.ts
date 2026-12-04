import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductNavigation, ProductSearchCriteria } from '../common/product-ui';
import { Rate, RatesApi } from './rates.api';

/** `#/rates` (S4-R055), RateController.js: name filter remembered in `searchCriteria.rates`, 15 rows per page. */
@Component({
  selector: 'mifos-p-rates',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './rates.html',
})
export class RatesComponent implements OnInit {
  private readonly api = inject(RatesApi);
  private readonly nav = inject(ProductNavigation);
  private readonly criteria = inject(ProductSearchCriteria);

  readonly RatesPerPage = 15;
  page = 1;
  rates: Rate[] = [];
  filterText = this.criteria.read('rates');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.rates = data));
  }

  onFilter(): void {
    this.criteria.save('rates', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewrate/' + id);
  }
}
