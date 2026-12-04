import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { Charge, ChargesApi } from './charges.api';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';

/** `#/charges` (S4-R007), ChargeController.js: name filter remembered in `searchCriteria.charges`, 15 rows per page. */
@Component({
  selector: 'mifos-p-charges',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './charges.html',
})
export class ChargesComponent implements OnInit {
  private readonly api = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);

  readonly ChargesPerPage = 15;
  page = 1;
  charges: Charge[] = [];
  filterText = this.criteria.read('charges');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.charges = data));
  }

  onFilter(): void {
    this.criteria.write('charges', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewcharge/' + id);
  }
}
