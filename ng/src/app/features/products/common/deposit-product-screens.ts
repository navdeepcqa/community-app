import { Directive, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { DepositKind, DepositProductsApi } from './deposit-products.api';
import { DepositProduct } from './deposit-product.model';
import { ProductDialogs } from './product-ui';
import { ChartSlab, incentivesForView, optionValue } from '../interest-chart/deposit-chart';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';

/** Fixed/RecurringDepositProductController.js: name filter remembered under `criteriaKey`, 15 rows per page. */
@Directive()
export abstract class DepositProductList implements OnInit {
  private readonly api = inject(DepositProductsApi);
  private readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);

  protected abstract readonly kind: DepositKind;
  protected abstract readonly criteriaKey: string;

  page = 1;
  depositproducts: DepositProduct[] | undefined;
  filterText = '';

  ngOnInit(): void {
    this.filterText = this.criteria.read(this.criteriaKey);
    this.api.getAll<DepositProduct>(this.kind).subscribe((data) => (this.depositproducts = data));
  }

  onFilter(): void {
    this.criteria.write(this.criteriaKey, this.filterText);
  }

  routeTo(id: number): void {
    this.nav.go('/view' + this.kind.replace(/s$/, '') + '/' + id);
  }
}

/** View Fixed/RecurringDepositProductController.js: product details, active chart and its incentives dialog. */
@Directive()
export abstract class DepositProductView implements OnInit {
  readonly productId = input<string | null>(null);
  private readonly api = inject(DepositProductsApi);
  private readonly nav = inject(NavigationService);
  private readonly dialogs = inject(ProductDialogs);

  @ViewChild('incentive') private incentiveTemplate?: TemplateRef<unknown>;

  protected abstract readonly kind: DepositKind;

  readonly optionValue = optionValue;
  depositproduct: DepositProduct | null = null;
  chartSlabs: ChartSlab[] | undefined;
  hasAccounting = false;

  ngOnInit(): void {
    this.api.get<DepositProduct>(this.kind, this.productId(), true).subscribe((data) => {
      this.depositproduct = data;
      this.chartSlabs = data.activeChart?.chartSlabs;
      this.hasAccounting = data.accountingRule?.id == 2;
    });
  }

  scrollto(link: string): void {
    this.nav.scrollTo(link);
  }

  incentives(index: number): void {
    const slab = this.depositproduct?.activeChart?.chartSlabs?.[index];
    if (!this.incentiveTemplate || !slab) {
      return;
    }
    const ref = this.dialogs.open(this.incentiveTemplate, { chartSlab: incentivesForView(slab), cancel: () => ref.dismiss('cancel') });
  }
}
