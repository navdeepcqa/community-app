import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, OnInit, inject, input } from '@angular/core';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { TransfersApi } from '../savings.api';
import { run } from '../savings-shared';
import { StandingInstruction } from '../savings.models';
import { NavigationService } from '../../../core/navigation.service';

/** `#/viewstandinginstruction/:instructionId` (S7-R003). Port of `views/accounttransfers/view_standinginstruction.html` + ViewStandingInstructionController. */
@Component({
  selector: 'mifos-v-accounttransfers-view-standinginstruction',
  standalone: true,
  // Angular 22 defaults to OnPush; the screens keep mutable state like the legacy views, checked on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './view-standinginstruction.html',
})
export class ViewStandinginstructionComponent implements OnInit {
  readonly routeParams = input<Record<string, string> | null>(null);
  private readonly api = inject(TransfersApi);
  private readonly nav = inject(NavigationService);

  attempted: Record<string, boolean> = {};
  standinginstruction?: StandingInstruction;
  /** `'true'`, or `false` when the instruction transfers between accounts of the same client. */
  allowclientedit: string | boolean = 'true';

  ngOnInit(): void {
    const standingInstructionId = this.routeParams()?.['instructionId'];
    run(this.api.standingInstruction<StandingInstruction>({ standingInstructionId }), (data) => {
      this.standinginstruction = data;
      if (data.fromClient?.id == data.toClient?.id) {
        this.allowclientedit = false;
      }
    });
  }

  cancel(): void {
    const c = this.standinginstruction?.fromClient;
    this.nav.go('/liststandinginstructions/' + c?.officeId + '/' + c?.id);
  }
}
