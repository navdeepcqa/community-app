import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { Rate, RatesApi } from './rates.api';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';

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
  private readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);

  readonly RatesPerPage = 15;
  page = 1;
  rates: Rate[] = [];
  filterText = this.criteria.read('rates');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.rates = data));
  }

  onFilter(): void {
    this.criteria.write('rates', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewrate/' + id);
  }
}
