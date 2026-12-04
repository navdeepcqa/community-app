import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, ViewChild, inject, input } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SharesApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { ProductOption, SavingsCharge, ShareAccount, ShareAccountForm, formValue } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** What the review step shows besides the form: the chosen product, savings account and period type names. */
interface ShareReview extends ShareAccountForm {
  productName?: unknown;
  savingsAccountNo?: unknown;
  minimumActivePeriodFrequencyValue?: unknown;
  lockinPeriodFrequencyValue?: unknown;
}

/**
 * `#/createshareaccount/:clientId` (S7-R045). Port of `views/shares/createshareaccount.html` + CreateShareAccountController:
 * a four-step wizard (details, terms, charges, review); the product's template fills price, shares and charges.
 */
@Component({
  selector: 'mifos-v-shares-createshareaccount',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './createshareaccount.html',
})
export class CreateshareaccountComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild(WizardComponent) private wizard?: WizardComponent;
  private readonly api = inject(SharesApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;
  readonly formValue = formValue;
  /** The comparator of the legacy `filter:currency.code:strict` (never defined, so a substring match). */
  readonly strict = undefined;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  products: ProductOption[] = [];
  chargeOptions: SavingsCharge[] = [];
  charges: SavingsCharge[] = [];
  formData: ShareAccountForm = {};
  sharedetails: ShareReview = {};
  data?: ShareAccount;
  clientId = '';
  clientName?: string;
  groupId?: number;
  groupName?: string;
  date: { submittedOnDate: Date } = { submittedOnDate: new Date() };
  chargeId?: number;
  disabled = true;
  errorchargeevent = false;
  labelchargeerror?: string;
  private inparams: Params = {};

  ngOnInit(): void {
    this.clientId = this.routeParams()?.['clientId'] ?? '';
    if (this.clientId) {
      this.inparams['clientId'] = this.clientId;
    }
    run(this.api.template<ShareAccount>({ ...this.inparams }), (data) => {
      this.products = data.productOptions ?? [];
      this.chargeOptions = data.chargeOptions ?? [];
      this.clientName = data.clientName;
    });
  }

  changeProduct(): void {
    this.inparams['productId'] = this.formData.productId;
    run(this.api.template<ShareAccount>({ ...this.inparams }), (data) => {
      this.data = data;
      this.formData.unitPrice = data.currentMarketPrice;
      this.formData.requestedShares = data.defaultShares;
      this.charges = data.charges ?? [];
      this.sharedetails = { ...structuredClone(this.formData), productName: formValue(this.products, this.formData.productId, 'id', 'name') };
    });
    this.disabled = false;
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
  }

  addCharge(chargeId: number | undefined): void {
    this.errorchargeevent = false;
    if (chargeId) {
      run(this.lookups.chargeTemplate<SavingsCharge>(chargeId), (data) => {
        data.chargeId = data.id;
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
      this.formData.charges.push({ chargeId: charge.chargeId, amount: charge.amount });
    }
    run(this.api.save({}, this.formData), (data) => this.nav.go('/viewshareaccount/' + data.resourceId));
  }

  cancel(): void {
    this.nav.go('/viewclient/' + this.clientId);
  }
}
