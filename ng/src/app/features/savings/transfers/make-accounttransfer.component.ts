import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { EnumOption, Params, run } from '../savings-shared';
import { AccountOption, ClientOption, OfficeOption, TransferTemplate } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

interface TransferForm {
  fromAccountId?: string;
  fromAccountType?: number;
  transferAmount?: number | string;
  toOfficeId?: number;
  toClientId?: number;
  toAccountType?: number;
  toAccountId?: number;
  transferDate?: Date | string;
  transferDescription?: string;
  locale?: string;
  dateFormat?: string;
  fromClientId?: number;
  fromOfficeId?: number;
}

/**
 * `#/accounttransfers/:accountType/:accountId` (S7-R026). Port of `views/accounttransfers/make_accounttransfer.html` +
 * MakeAccountTransferController: the transfer template is re-read (with the form as query) whenever the destination
 * office, client, account type or account changes; saving goes to the source loan or savings account.
 */
@Component({
  selector: 'mifos-v-accounttransfers-make-accounttransfer',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './make-accounttransfer.html',
})
export class MakeAccounttransferComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  formData: TransferForm = {};
  transfer?: TransferTemplate;
  toOffices: OfficeOption[] = [];
  toClients: ClientOption[] = [];
  toAccountTypes: EnumOption[] = [];
  toAccounts: AccountOption[] = [];
  toClientData?: ClientOption | string;
  private fromAccountType = 0;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    const accountType = p['accountType'] || '';
    this.fromAccountType = accountType == 'fromsavings' ? 2 : accountType == 'fromloans' ? 1 : 0;
    const params = { fromAccountId: p['accountId'], fromAccountType: this.fromAccountType };
    this.formData = { fromAccountId: params.fromAccountId, fromAccountType: params.fromAccountType };
    run(this.api.transferTemplate<TransferTemplate>(params), (data) => {
      this.transfer = data;
      this.toOffices = data.toOfficeOptions ?? [];
      this.toAccountTypes = data.toAccountTypeOptions ?? [];
      this.formData.transferAmount = data.transferAmount;
    });
  }

  back(): void {
    window.history.back();
  }

  changeClient(client: ClientOption): void {
    this.formData.toClientId = client.id;
    this.changeEvent();
  }

  /** The legacy controller re-read the template with the form itself as query, after removing the amount, date and description. */
  changeEvent(): void {
    delete this.formData.transferAmount;
    delete this.formData.transferDate;
    delete this.formData.transferDescription;
    run(this.api.transferTemplate<TransferTemplate>({ ...this.formData } as Params), (data) => {
      this.transfer = data;
      this.toOffices = data.toOfficeOptions ?? [];
      this.toAccountTypes = data.toAccountTypeOptions ?? [];
      this.toClients = data.toClientOptions ?? [];
      this.toAccounts = data.toAccountOptions ?? [];
      this.formData.transferAmount = data.transferAmount;
    });
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    if (this.formData.transferDate) {
      this.formData.transferDate = this.fmt.date(this.formData.transferDate);
    }
    this.formData.fromClientId = this.transfer?.fromClient?.id;
    this.formData.fromOfficeId = this.transfer?.fromClient?.officeId;
    run(this.api.createTransfer<{ loanId?: number; savingsId?: number }>(this.formData), (data) => {
      if (this.fromAccountType == 1) {
        this.nav.go('/viewloanaccount/' + data.loanId);
      } else if (this.fromAccountType == 2) {
        this.nav.go('/viewsavingaccount/' + data.savingsId);
      }
    });
  }
}
