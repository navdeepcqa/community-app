import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxGroup } from './tax.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/taxgroups` (S4-R048): tax groups ordered by name (TaxGroupController.js). */
@Component({
  selector: 'mifos-p-tax-groups',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './tax-groups.html',
})
export class TaxGroupsComponent implements OnInit {
  private readonly api = inject(TaxApi);
  private readonly nav = inject(NavigationService);

  taxgroups: TaxGroup[] = [];

  ngOnInit(): void {
    this.api.groups().subscribe((data) => (this.taxgroups = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewtaxgroup/' + id);
  }
}
