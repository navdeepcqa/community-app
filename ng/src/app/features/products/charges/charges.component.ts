import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductNavigation, ProductSearchCriteria } from '../common/product-ui';
import { Charge, ChargesApi } from './charges.api';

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
  private readonly nav = inject(ProductNavigation);
  private readonly criteria = inject(ProductSearchCriteria);

  readonly ChargesPerPage = 15;
  page = 1;
  charges: Charge[] = [];
  filterText = this.criteria.read('charges');

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.charges = data));
  }

  onFilter(): void {
    this.criteria.save('charges', this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/viewcharge/' + id);
  }
}
