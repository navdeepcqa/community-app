import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS, ProductDialogs } from '../common/product-ui';
import { Collateral, CollateralsApi } from './collaterals.api';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewcollateral/:id` (S4-R010), ViewCollateralController.js: details and the delete confirmation dialog. */
@Component({
  selector: 'mifos-p-viewcollateral',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewcollateral.html',
})
export class ViewcollateralComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(CollateralsApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(ProductDialogs);

  @ViewChild('deletecollateralprod') private deleteTemplate!: TemplateRef<unknown>;

  collateralId: string | null = null;
  collateral: Collateral | null = null;

  ngOnInit(): void {
    this.collateralId = this.id();
    this.api.get(this.collateralId).subscribe((data) => (this.collateral = data));
  }

  deleteCollateral(): void {
    const ref = this.dialogs.open(this.deleteTemplate, {
      delete: () =>
        this.api.delete(this.collateralId).subscribe(() => {
          ref.close('delete');
          this.nav.go('/viewcollateral/' + this.collateralId);
        }),
      cancel: () => ref.dismiss('cancel'),
    });
  }
}
