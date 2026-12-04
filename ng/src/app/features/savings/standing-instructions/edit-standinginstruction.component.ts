import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { run } from '../savings-shared';
import { StandingInstruction } from '../savings.models';
import { StandingInstructionForm } from './si-form';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/**
 * `#/editstandinginstruction/:instructionId/:from` (S7-R002). Port of `views/accounttransfers/edit_standinginstruction.html`
 * + EditStandingInstructionController (`from` = `list` returns to the client's list, otherwise to the instruction).
 */
@Component({
  selector: 'mifos-v-accounttransfers-edit-standinginstruction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './edit-standinginstruction.html',
})
export class EditStandinginstructionComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  private readonly nav = inject(NavigationService);
  private readonly fmt = inject(FormatService);
  readonly cmp = sameValue;

  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  formData: StandingInstructionForm = {};
  standinginstruction?: StandingInstruction;
  standingInstructionId = '';
  fromlist = false;
  from = '';
  recurrenceOnMonthDay?: Date | string;
  showselctclient = 'false';
  allowclientedit: string | boolean = 'true';

  ngOnInit(): void {
    const p = this.routeParams() ?? {};
    this.standingInstructionId = p['instructionId'];
    this.fromlist = p['from'] == 'list';
    this.from = p['from'];
    run(this.api.standingInstruction<StandingInstruction>({ standingInstructionId: this.standingInstructionId, associations: 'template' }), (data) => {
      this.standinginstruction = data;
      this.formData = {
        priority: data.priority?.id,
        status: data.status?.id,
        instructionType: data.instructionType?.id,
        amount: data.amount,
        validFrom: data.validFrom as number[],
        validTill: data.validTill as number[],
        recurrenceType: data.recurrenceType?.id,
        recurrenceInterval: data.recurrenceInterval,
      };
      if (data.recurrenceFrequency) {
        this.formData.recurrenceFrequency = data.recurrenceFrequency.id;
      }
      if (data.fromClient?.id == data.toClient?.id) {
        this.allowclientedit = false;
      }
      if (data.recurrenceOnMonthDay) {
        // [month, day] + this year, through the date filter (which returns an array unchanged), then `new Date(...)`
        data.recurrenceOnMonthDay.push(new Date().getFullYear());
        this.recurrenceOnMonthDay = new Date(String(this.fmt.date(data.recurrenceOnMonthDay, 'dd MMMM')));
      }
      this.formData.validFrom = new Date(String(this.formData.validFrom));
      if (this.formData.validTill) {
        this.formData.validTill = new Date(String(this.formData.validTill));
      }
    });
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
    run(this.api.updateStandingInstruction(this.standingInstructionId, this.formData), () => this.nav.go('/viewstandinginstruction/' + this.standingInstructionId));
  }

  cancel(): void {
    if (this.fromlist) {
      const c = this.standinginstruction?.fromClient;
      this.nav.go('/liststandinginstructions/' + c?.officeId + '/' + c?.id);
    } else {
      this.nav.go('/viewstandinginstruction/' + this.standingInstructionId);
    }
  }
}
