import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { FloatingRate, FloatingRatesApi } from './floating-rates.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/floatingrates` (S4-R011), FloatingRatesController.js: name-ordered list with a (not remembered) text filter. */
@Component({
  selector: 'mifos-p-floating-rates',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './floating-rates.html',
})
export class FloatingRatesComponent implements OnInit {
  private readonly api = inject(FloatingRatesApi);
  private readonly nav = inject(NavigationService);

  floatingrates: FloatingRate[] = [];
  filterText: string | undefined;

  ngOnInit(): void {
    this.api.getAll().subscribe((data) => (this.floatingrates = data));
  }

  routeTo(id: number): void {
    this.nav.go('/viewfloatingrate/' + id);
  }
}
