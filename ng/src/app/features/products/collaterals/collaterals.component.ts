import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { Collateral, CollateralsApi } from './collaterals.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/collaterals` (S4-R009), CollateralController.js. */
@Component({
  selector: 'mifos-p-collaterals',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './collaterals.html',
})
export class CollateralsComponent implements OnInit {
  private readonly api = inject(CollateralsApi);
  private readonly nav = inject(NavigationService);

  /**
   * The legacy view pages by `CollateralsPerPage` while its controller set `CollateralPerPage`, so the page size was
   * never defined; kept undefined to show exactly the same rows and pager.
   */
  readonly CollateralsPerPage: number | undefined = undefined;
  page = 1;
  collaterals: Collateral[] | undefined;

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.collaterals = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewcollateral/' + id);
  }
}
