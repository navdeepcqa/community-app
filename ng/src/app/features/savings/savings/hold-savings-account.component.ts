import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { LookupApi, SavingsApi } from '../savings.api';
import { run } from '../savings-shared';
import { CodeValue } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

interface HoldForm {
  transactionAmount?: string;
  lien?: boolean;
  transactionDate?: Date | string;
  reasonForBlock?: string;
  locale?: string;
  dateFormat?: string;
}

/** Hold option → [command, reasons code id, show amount/date, show reasons]. */
const HOLD_OPTIONS: Record<string, { command: string; codeId: number; amount: boolean; reasons: boolean }> = {
  savingsAccountBlock: { command: 'block', codeId: 35, amount: false, reasons: true },
  savingsAccountUnBlock: { command: 'unblock', codeId: 35, amount: false, reasons: false },
  debitTransactionFreeze: { command: 'blockDebit', codeId: 36, amount: false, reasons: true },
  debitTransactionUnFreeze: { command: 'unblockDebit', codeId: 36, amount: false, reasons: false },
  creditTransactionFreeze: { command: 'blockCredit', codeId: 37, amount: false, reasons: true },
  creditTransactionUnFreeze: { command: 'unblockCredit', codeId: 37, amount: false, reasons: false },
  savingsTransactionFreeze: { command: 'holdAmount', codeId: 38, amount: true, reasons: true },
};

/**
 * `#/savingaccount/:savingsId/hold` (S7-R016). Port of `views/savings/hold_savings_account.html` + HoldSavingsAccountController:
 * block/unblock the account, debits or credits, or hold an amount, with the reason code values of the chosen option.
 * (The legacy controller called an undefined `route.reload()` after loading the reasons, which only raised an error.)
 */
@Component({
  selector: 'mifos-v-savings-hold-savings-account',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './hold-savings-account.html',
})
export class HoldSavingsAccountComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(SavingsApi);
  private readonly lookups = inject(LookupApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  savingsId = '';
  holdOption?: string;
  formData: HoldForm = {};
  reasons: CodeValue[] = [];
  showHoldAccount = false;
  showHoldReasons = false;

  ngOnInit(): void {
    this.savingsId = this.routeParams()?.['savingsId'] ?? '';
  }

  holdChange(holdParam: string | undefined): void {
    const option = holdParam ? HOLD_OPTIONS[holdParam] : undefined;
    this.showHoldAccount = !!option?.amount;
    this.showHoldReasons = !!option?.reasons;
    if (option) {
      run(this.lookups.codeValues<CodeValue[]>(option.codeId), (data) => (this.reasons = data));
    }
  }

  cancel(): void {
    this.nav.go('/viewsavingaccount/' + this.savingsId);
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.lien = this.formData.lien || false;
    this.formData.transactionDate = this.fmt.date(this.formData.transactionDate);
    const option = this.holdOption ? HOLD_OPTIONS[this.holdOption] : undefined;
    if (!option) {
      return;
    }
    const params = { savingsId: this.savingsId, command: option.command };
    const done = () => this.nav.go('/viewsavingaccount/' + this.savingsId);
    if (this.holdOption === 'savingsTransactionFreeze') {
      run(this.api.transactionCommand(params, this.formData), done);
    } else {
      // Unblocking the account posts no body (the legacy controller passed an undefined legacy `accountId`).
      run(this.api.block(params, this.holdOption === 'savingsAccountUnBlock' ? null : this.formData), done);
    }
  }
}
