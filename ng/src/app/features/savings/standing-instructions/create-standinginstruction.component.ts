import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { Params, run } from '../savings-shared';
import { StandingInstruction } from '../savings.models';
import { StandingInstructionForm } from './si-form';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/createstandinginstruction/:officeId/:clientId/:accountType` (S7-R001). Port of
 * `views/accounttransfers/create_standinginstruction.html` + CreateStandingInstructionController: the template is re-read
 * with the form as query on every source/destination change; "own account" copies the source office and client.
 */
@Component({
  selector: 'mifos-v-accounttransfers-create-standinginstruction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './create-standinginstruction.html',
})
export class CreateStandinginstructionComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  readonly restrictDate = new Date();
  readonly destinationOptions = [
    { id: 1, name: 'own account' },
    { id: 2, name: 'with in bank' },
  ];
  attempted: Record<string, boolean> = {};
  formData: StandingInstructionForm = {};
  standinginstruction?: StandingInstruction;
  destination?: number;
  recurrenceOnMonthDay?: Date | string;
  showselctclient = 'false';
  allowclientedit = 'true';

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    const accountType = p['accountType'] || '';
    const fromAccountType = accountType == 'fromsavings' ? 2 : accountType == 'fromloans' ? 1 : 0;
    this.formData = { fromOfficeId: Number(p['officeId']), fromClientId: Number(p['clientId']), fromAccountType };
    run(this.api.standingInstructionTemplate<StandingInstruction>({ ...this.formData }), (data) => {
      this.standinginstruction = data;
    });
  }

  changeEvent(): void {
    run(this.api.standingInstructionTemplate<StandingInstruction>({ ...this.formData } as Params), (data) => {
      this.standinginstruction = data;
      this.formData.transferAmount = data.transferAmount;
    });
  }

  changedestination(): void {
    if (this.destination == 1) {
      this.allowclientedit = 'false';
      this.formData.toOfficeId = this.formData.fromOfficeId;
      this.formData.toClientId = this.formData.fromClientId;
      this.changeEvent();
    } else {
      this.allowclientedit = 'true';
      this.formData.toOfficeId = null;
      this.formData.toClientId = null;
    }
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    if (this.formData.validFrom) {
      this.formData.validFrom = this.fmt.date(this.formData.validFrom);
    }
    if (this.formData.validTill) {
      this.formData.validTill = this.fmt.date(this.formData.validTill);
    }
    if (this.recurrenceOnMonthDay) {
      this.formData.recurrenceOnMonthDay = this.fmt.date(this.recurrenceOnMonthDay, 'dd MMMM');
      this.formData.monthDayFormat = 'dd MMMM';
    }
    this.formData.fromClientId = this.standinginstruction?.fromClient?.id;
    this.formData.fromOfficeId = this.standinginstruction?.fromClient?.officeId;
    run(this.api.createStandingInstruction<{ clientId?: number }>(this.formData), (data) => this.nav.go('/viewclient/' + data.clientId));
  }
}
