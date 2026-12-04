import { ChangeDetectionStrategy, Component, DoCheck, OnInit, ViewChild, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ChargeSummary, NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { deepCopy, extendSummary, setSummary } from '../common/product-wizard';
import { ChargesApi } from '../charges/charges.api';
import { WizardComponent } from '../../../shared/wizard.component';
import { ShareProductForm, ShareProductPreview, ShareProductTemplate } from './share-product.model';
import { ShareProductsApi } from './share-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/createshareproduct` (S4-R017), CreateShareProductController.js: the share product wizard with its summary step. */
@Component({
  selector: 'mifos-p-createshareproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createshareproduct.html',
})
export class CreateshareproductComponent implements OnInit, DoCheck {
  private readonly api = inject(ShareProductsApi);
  private readonly chargesApi = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  @ViewChild(WizardComponent) private wizard?: WizardComponent;

  readonly cmp = sameValue;
  readonly setSummary = setSummary;
  attempted: Record<string, boolean> = {};
  visitValidation = false;
  isClicked = false;
  formData: ShareProductForm = { marketPricePeriods: [] };
  shareproduct: ShareProductPreview = {};
  product: ShareProductTemplate | null = null;
  charges: ChargeSummary[] = [];
  chargeId: number | string | null = null;
  assetAccountOptions: NamedOption[] = [];
  equityAccountOptions: NamedOption[] = [];
  liabilityAccountOptions: NamedOption[] = [];
  incomeAccountOptions: NamedOption[] = [];

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.product = data;
      data.chargeOptions = data.chargeOptions || [];
      const accounts = data.accountingMappingOptions ?? {};
      this.assetAccountOptions = accounts.assetAccountOptions || [];
      this.equityAccountOptions = accounts.equityAccountOptions || [];
      this.liabilityAccountOptions = accounts.liabilityAccountOptions || [];
      this.incomeAccountOptions = accounts.incomeAccountOptions || [];
      this.formData.currencyCode = data.currencyOptions?.[0]?.code;
      this.formData.digitsAfterDecimal = data.currencyOptions?.[0]?.decimalPlaces;
      this.formData.allowDividendCalculationForInactiveClients = false;
      this.formData.accountingRule = '1';
      this.shareproduct = deepCopy(this.formData);
    });
  }

  ngDoCheck(): void {
    extendSummary(this.shareproduct, this.formData);
  }

  /** The (read-only) share capital: nominal price × shares to be issued. */
  capitalValue(): number | string {
    const value = (this.formData.unitPrice as number) * (this.formData.sharesIssued as number);
    return isNaN(value) ? '' : value;
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
    this.isClicked = true;
  }

  addMarketPricePeriod(): void {
    this.formData.marketPricePeriods.push({ locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat });
  }

  deleteMarketPricePeriod(index: number): void {
    this.formData.marketPricePeriods.splice(index, 1);
  }

  chargeSelected(chargeId: number | string | null): void {
    if (chargeId) {
      this.chargesApi.get(chargeId, true).subscribe((data) => {
        this.charges.push({ ...data, chargeId: data.id });
        this.chargeId = '';
      });
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  cancel(): void {
    this.nav.go('/shareproducts');
  }

  submit(): void {
    for (const period of this.formData.marketPricePeriods) {
      period.fromDate = this.fmt.date(period.fromDate);
    }
    this.formData.chargesSelected = this.charges.map((c) => ({ id: c.id }));
    this.formData.locale = this.fmt.localeCode;
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewshareproduct/' + data.resourceId));
  }
}
