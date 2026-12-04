import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SharesApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { ProductOption, SavingsCharge, ShareAccount, ShareAccountForm } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** `#/editshareaccount/:accountId` (S7-R047). Port of `views/shares/editshareaccount.html` + EditShareAccountController. */
@Component({
  selector: 'mifos-v-shares-editshareaccount',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './editshareaccount.html',
})
export class EditshareaccountComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SharesApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  products: ProductOption[] = [];
  chargeOptions: SavingsCharge[] = [];
  charges: SavingsCharge[] = [];
  formData: ShareAccountForm = {};
  data?: ShareAccount;
  clientId?: number | string;
  clientName?: string;
  chargeId?: number;
  errorchargeevent = false;
  labelchargeerror?: string;
  private accountId = '';
  private inparams: Params = {};

  ngOnInit(): void {
    this.accountId = this.routeParams()?.['accountId'] ?? '';
    this.clientId = this.routeParams()?.['clientId'];
    run(this.api.get<ShareAccount>({ shareAccountId: this.accountId, template: 'true' }), (data) => {
      const purchased = data.purchasedShares?.[0];
      this.data = data;
      this.formData.submittedDate = new Date(String(data.timeline?.submittedOnDate));
      this.products = data.productOptions ?? [];
      this.chargeOptions = data.chargeOptions ?? [];
      this.charges = data.charges ?? [];
      this.formData.productId = data.productId;
      this.formData.savingsAccountId = data.savingsAccountId;
      this.formData.applicationDate = new Date(String(purchased?.purchasedDate));
      this.formData.requestedShares = purchased?.numberOfShares;
      this.formData.unitPrice = purchased?.purchasedPrice;
      this.formData.externalId = data.externalId;
      this.formData.minimumActivePeriod = data.minimumActivePeriod;
      this.formData.minimumActivePeriodFrequencyType = data.minimumActivePeriodTypeEnum?.id;
      this.formData.lockinPeriodFrequency = data.lockinPeriod;
      this.formData.lockinPeriodFrequencyType = data.lockPeriodTypeEnum?.id;
      this.formData.allowDividendCalculationForInactiveClients = data.allowDividendCalculationForInactiveClients;
      this.clientName = data.clientName;
      this.clientId = data.clientId;
      if (data.clientId) {
        this.inparams['clientId'] = data.clientId;
      }
    });
  }

  changeProduct(): void {
    this.inparams['productId'] = this.formData.productId;
    run(this.api.template<ShareAccount>({ ...this.inparams }), (data) => (this.data = data));
  }

  addCharge(chargeId: number | undefined): void {
    this.errorchargeevent = false;
    if (chargeId) {
      run(this.lookups.chargeTemplate<SavingsCharge>(chargeId), (data) => {
        data.chargeId = data.id;
        delete data.id;
        this.charges.push(data);
        this.chargeId = undefined;
      });
    } else {
      this.errorchargeevent = true;
      this.labelchargeerror = 'selectcharge';
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  submit(): void {
    this.formData.submittedDate = this.fmt.date(this.formData.submittedDate);
    this.formData.applicationDate = this.fmt.date(this.formData.applicationDate);
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.charges = [];
    if (this.clientId) {
      this.formData.clientId = this.clientId;
    }
    for (const charge of this.charges) {
      this.formData.charges.push({ id: charge.id, chargeId: charge.chargeId, amount: charge.amountOrPercentage });
    }
    run(this.api.put({ shareAccountId: this.accountId }, this.formData), (data) => this.nav.go('/viewshareaccount/' + data.resourceId));
  }

  cancel(): void {
    this.nav.go('/viewshareaccount/' + this.accountId);
  }
}
