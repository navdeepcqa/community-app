import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { TaxApi, TaxComponent } from './tax.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/taxcomponents` (S4-R044): tax components ordered by name (TaxComponentController.js). */
@Component({
  selector: 'mifos-p-tax-components',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './tax-components.html',
})
export class TaxComponentsComponent implements OnInit {
  private readonly api = inject(TaxApi);
  private readonly nav = inject(NavigationService);

  taxcomponents: TaxComponent[] = [];

  ngOnInit(): void {
    this.api.components().subscribe((data) => (this.taxcomponents = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewtaxcomponent/' + id);
  }
}
