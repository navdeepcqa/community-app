import { Directive, OnInit, inject, input } from '@angular/core';
import { LookupApi, SavingsApi } from './savings.api';
import { run } from './savings-shared';
import { SavingsCharge } from './savings.models';
import { FormatService } from '../../shared/format/format.service';
import { NavigationService } from '../../core/navigation.service';
import { sameValue } from '../../shared/forms';

export interface AccountChargeForm {
  chargeId?: number;
  amount?: number | string;
  feeInterval?: number | string;
  locale?: string;
  monthDayFormat?: string;
  feeOnMonthDay?: string;
  dateFormat?: string;
  dueDate?: string;
}

interface ChargeDetails extends SavingsCharge {
  chargeCalculationTypeOptions?: { id: number; value?: string }[];
  chargeTimeTypeOptions?: { id: number; value?: string }[];
}

/**
 * "Add charge" form shared by savings, fixed deposit and recurring deposit accounts (AddNewSavingsChargeController,
 * AddNewFixedDepositChargeController, AddNewRecurringDepositChargeController): the account's charge options, the chosen
 * charge's details, then `POST /savingsaccounts/:id/charges` and back to the account.
 */
@Directive()
export abstract class AccountChargeFormBase implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  /** The account view to return to, e.g. `/viewsavingaccount/`. */
  protected abstract readonly accountView: string;
  /** Savings: withdrawal and no-activity fees have no due date; deposits: only withdrawal fees. */
  protected abstract readonly noDueDateFees: string[];

  attempted: Record<string, boolean> = {};
  cancelRoute = '';
  date: { due?: Date | string; specificduedate?: Date | string } = {};
  formData: AccountChargeForm = {};
  chargeOptions: SavingsCharge[] = [];
  chargeDetails?: ChargeDetails;
  chargeCalculationType?: number;
  chargeTimeType?: number;
  /** The legacy view tested `chargeTimeType.value` on the numeric id, so the "repeats every" row never shows. */
  readonly chargeTimeTypeValue: string | undefined = undefined;
  chargeTimeTypeAnnualOrMonth = false;
  /** `dueDateNotRequired` (savings) / `withDrawCharge` (deposits). */
  noDueDate = false;

  ngOnInit(): void {
    this.cancelRoute = this.routeParams()?.['id'] ?? '';
    run(this.api.chargeTemplate<{ chargeOptions?: SavingsCharge[] }>({ accountId: this.cancelRoute, resourceType: 'template' }), (data) => {
      this.chargeOptions = data.chargeOptions ?? [];
    });
  }

  chargeSelected(id: number | undefined): void {
    run(this.lookups.chargeTemplate<ChargeDetails>(id ?? ''), (data) => {
      this.chargeCalculationType = data.chargeCalculationType?.id;
      this.chargeTimeType = data.chargeTimeType?.id;
      this.chargeDetails = data;
      this.formData.amount = data.amount;
      const timeType = data.chargeTimeType?.value ?? '';
      if (this.noDueDateFees.includes(timeType)) {
        this.noDueDate = true;
      } else if (this.noDueDateFees.length === 1) {
        // deposits: `withDrawCharge = value === 'Withdrawal Fee'` on every selection
        this.noDueDate = false;
      }
      this.formData.feeInterval = data.feeInterval;
      if (timeType === 'Annual Fee' || timeType === 'Monthly Fee') {
        this.chargeTimeTypeAnnualOrMonth = true;
      }
    });
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    if (this.noDueDate !== true) {
      if (this.chargeTimeTypeAnnualOrMonth === true) {
        this.formData.monthDayFormat = 'dd MMMM';
        this.formData.feeOnMonthDay = this.date.due ? this.fmt.date(this.date.due, 'dd MMMM') : '';
      } else {
        this.formData.dateFormat = this.fmt.dateFormat;
        this.formData.dueDate = this.date.specificduedate ? this.fmt.date(this.date.specificduedate) : '';
      }
    }
    run(this.api.addCharge({ accountId: this.cancelRoute }, this.formData), () => this.nav.go(this.accountView + this.cancelRoute));
  }
}
