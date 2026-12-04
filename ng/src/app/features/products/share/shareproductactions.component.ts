import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ShareProduct } from './share-product.model';
import { DividendForm, ShareProductsApi } from './share-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** Transaction fields of the shared template (hidden for dividends, so never sent unless typed into). */
interface HiddenTransactionFields {
  withdrawBalance?: boolean;
  transactionAmount?: string;
  paymentTypeId?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
  amount?: string;
  note?: string;
}

/**
 * `#/shareproduct/:productId/:action` and `#/shareproduct/:productId/:dividendId/:action` (S4-R053/R054),
 * ShareProductActionsController.js. Only `createdividend` is implemented (dividend period and amount); the template is
 * shared with the share account transaction form, whose other fields stay hidden here.
 */
@Component({
  selector: 'mifos-p-shareproductactions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './shareproductactions.html',
})
export class ShareproductactionsComponent implements OnInit {
  readonly productId = input<string | null>(null);
  readonly dividendId = input<string | null>(null);
  readonly action = input<string | null>(null);
  readonly accountId = input<string | null>(null);
  private readonly api = inject(ShareProductsApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  formData: DividendForm & HiddenTransactionFields = {};
  /** The template's payment date field (bound to an undefined model name in the original). */
  paymentDate: Date | string | undefined;
  shareproductDetails: ShareProduct | null = null;
  createdividend = false;
  title: string | undefined;
  fromDatelabelName: string | undefined;
  endDatelabelName: string | undefined;
  taskPermissionName = '';

  // Fields of the shared transaction template that this screen never shows.
  readonly paymentTypes: { id: number; name?: string }[] = [];
  readonly withdrawBalance = false;
  isTransaction = false;
  readonly transactionAmountField = false;
  readonly paymentDatefield = false;
  readonly showAmountField = false;
  readonly showAnnualAmountField = false;
  readonly showNoteField = false;
  readonly showDelete = false;
  readonly waiveCharge = false;
  readonly inactivateCharge = false;
  showPaymentDetails = false;
  accountBalance: string | undefined;
  labelName: string | undefined;
  modelName = '';

  ngOnInit(): void {
    if (this.actionName() === 'createdividend') {
      this.api.get(this.productId()).subscribe((data) => (this.shareproductDetails = data));
      this.title = 'label.heading.initiatedividend';
      this.fromDatelabelName = 'label.input.dividendperiodstartdate';
      this.endDatelabelName = 'label.input.dividendperiodenddate';
      this.createdividend = true;
      this.taskPermissionName = 'CREATE_SHAREDIVIDEND';
    }
  }

  actionName(): string {
    return this.action() || '';
  }

  cancel(): void {
    this.nav.go('/dividends/' + this.productId());
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    if (this.actionName() === 'createdividend') {
      this.formData.dividendPeriodStartDate = this.fmt.date(this.formData.dividendPeriodStartDate);
      this.formData.dividendPeriodEndDate = this.fmt.date(this.formData.dividendPeriodEndDate);
    }
    this.api.createDividend(this.productId(), this.formData).subscribe(() => this.nav.go('/dividends/' + this.productId()));
  }
}
