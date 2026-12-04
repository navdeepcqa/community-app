import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, TemplateRef, ViewChild, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { Page, Paginator, Params, SavingsDialogs, run } from '../savings-shared';
import { StandingInstruction } from '../savings.models';
import { FormatService } from '../../../shared/format/format.service';
import { sameValue } from '../../../shared/forms';

interface SearchForm {
  fromOfficeId?: number;
  fromClientId?: number | string;
  fromAccountType?: number;
  fromAccountId?: number | string;
  clientName?: string;
  transferType?: number;
}

/**
 * `#/liststandinginstructions/:officeId/:clientId` (S7-R004). Port of `views/accounttransfers/list_standinginstruction.html`
 * + ListStandingInstructionController: search a client's standing instructions (14 per page) and delete one.
 */
@Component({
  selector: 'mifos-v-accounttransfers-list-standinginstruction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './list-standinginstruction.html',
})
export class ListStandinginstructionComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  @ViewChild('deleteDialog') private deleteDialog?: TemplateRef<unknown>;
  private readonly api = inject(TransfersApi);
  private readonly fmt = inject(FormatService);
  private readonly dialogs = inject(SavingsDialogs);
  readonly cmp = sameValue;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  formData: SearchForm = {};
  fromClient = false;
  standinginstruction?: StandingInstruction;
  displayResults = false;
  isCollapsed = true;
  instructions?: Paginator<StandingInstruction>;

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    if (p['clientId']) {
      this.formData = { fromOfficeId: Number(p['officeId']), fromClientId: Number(p['clientId']), fromAccountType: 2 };
      this.fromClient = true;
    } else {
      this.formData = { fromAccountType: 2 };
      this.fromClient = false;
    }
    run(this.api.standingInstructionTemplate<StandingInstruction>({ ...this.formData }), (data) => {
      this.standinginstruction = data;
      if (data.fromClient) {
        this.formData.clientName = data.fromClient.displayName;
        this.searchTransaction();
      }
    });
  }

  searchTransaction(): void {
    this.displayResults = true;
    this.instructions = new Paginator<StandingInstruction>((offset, limit, done) => {
      const params: Params = { offset, limit, locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat };
      if (this.formData.transferType) {
        params['transferType'] = this.formData.transferType;
      }
      if (this.formData.clientName) {
        params['clientName'] = this.formData.clientName;
      }
      if (this.formData.fromClientId) {
        params['clientId'] = this.formData.fromClientId;
      }
      if (this.formData.fromAccountId) {
        params['fromAccountId'] = this.formData.fromAccountId;
        params['fromAccountType'] = this.formData.fromAccountType;
      }
      this.api.standingInstruction<Page<StandingInstruction>>(params).subscribe({ next: done, error: () => undefined });
    }, 14);
    this.isCollapsed = false;
  }

  deletestandinginstruction(id: number | undefined): void {
    this.dialogs.open(this.deleteDialog, (dialog) => ({
      delete: () =>
        run(this.api.cancelStandingInstruction(id ?? ''), () => {
          this.searchTransaction();
          dialog.close('delete');
        }),
      cancel: () => dialog.dismiss('cancel'),
    }));
  }
}
