import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { ChargeSummary, NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChargesApi } from '../charges/charges.api';
import { ShareProduct, ShareProductForm } from './share-product.model';
import { ShareProductsApi } from './share-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/editshareproduct/:id` (S4-R018), EditShareProductController.js. */
@Component({
  selector: 'mifos-p-editshareproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editshareproduct.html',
})
export class EditshareproductComponent implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(ShareProductsApi);
  private readonly chargesApi = inject(ChargesApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  visitValidation = false;
  formData: ShareProductForm = { marketPricePeriods: [] };
  product: ShareProduct | null = null;
  charges: ChargeSummary[] = [];
  chargeId: number | string | null = null;
  assetAccountOptions: NamedOption[] = [];
  equityAccountOptions: NamedOption[] = [];
  liabilityAccountOptions: NamedOption[] = [];
  incomeAccountOptions: NamedOption[] = [];

  ngOnInit(): void {
    this.api.get(this.id(), true).subscribe((data) => this.load(data));
  }

  private load(data: ShareProduct): void {
    const f = this.formData;
    this.product = data;
    this.charges = data.charges ?? [];
    f.marketPricePeriods = data.marketPrice ?? [];
    for (const period of f.marketPricePeriods) {
      period.fromDate = new Date(period.fromDate as string);
    }
    const accounts = data.accountingMappingOptions ?? {};
    this.assetAccountOptions = accounts.assetAccountOptions || [];
    this.equityAccountOptions = accounts.equityAccountOptions || [];
    this.liabilityAccountOptions = accounts.liabilityAccountOptions || [];
    this.incomeAccountOptions = accounts.incomeAccountOptions || [];

    f.name = data.name;
    f.shortName = data.shortName;
    f.description = data.description;
    f.currencyCode = data.currency?.code;
    f.digitsAfterDecimal = data.currency?.decimalPlaces;
    f.inMultiplesOf = data.currency?.inMultiplesOf;
    f.totalShares = data.totalShares;
    f.sharesIssued = data.totalSharesIssued;
    f.unitPrice = data.unitPrice;
    f.shareCapital = data.shareCapital;
    f.minimumShares = data.minimumShares;
    f.nominalShares = data.nominalShares;
    f.maximumShares = data.maximumShares;
    f.allowDividendCalculationForInactiveClients = data.allowDividendCalculationForInactiveClients;
    f.lockinPeriodFrequency = data.lockinPeriod;
    f.lockinPeriodFrequencyType = data.lockPeriodTypeEnum?.id;
    f.minimumActivePeriodForDividends = data.minimumActivePeriod;
    f.minimumactiveperiodFrequencyType = data.minimumActivePeriodForDividendsTypeEnum?.id;
    data.chargeOptions = data.chargeOptions || [];
    f.digitsAfterDecimal = data.currencyOptions?.[0]?.decimalPlaces;
    f.accountingRule = data.accountingRule?.id;
    f.shareReferenceId = data.accountingMappings?.shareReferenceId?.id;
    f.incomeFromFeeAccountId = data.accountingMappings?.incomeFromFeeAccountId?.id;
    f.shareEquityId = data.accountingMappings?.shareEquityId?.id;
    f.shareSuspenseId = data.accountingMappings?.shareSuspenseId?.id;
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
    const chargesSelected = this.charges.map((c) => ({ id: c.id }));
    for (const period of this.formData.marketPricePeriods) {
      period.fromDate = this.fmt.date(period.fromDate);
      period.locale = this.fmt.localeCode;
      period.dateFormat = this.fmt.dateFormat;
    }
    this.formData.chargesSelected = chargesSelected;
    this.formData.locale = this.fmt.localeCode;
    this.api.update(this.product?.id, this.formData).subscribe((data) => this.nav.go('/viewshareproduct/' + data.resourceId));
  }
}
