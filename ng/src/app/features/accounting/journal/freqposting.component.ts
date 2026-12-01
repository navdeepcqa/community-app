import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccFreqPostingController, AccFreqPostingControllerDeps } from './acc-freq-posting.ctrl';

/**
 * `#/freqposting` (S8-R006). Port of `views/accounting/freqposting.html` + AccFreqPostingController.
 */
@Component({
  selector: 'mifos-a-freqposting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './freqposting.html',
})
export class FreqpostingComponent extends LegacyScreen {
  protected readonly controllerFn = AccFreqPostingController;
  protected readonly controllerDeps = AccFreqPostingControllerDeps;
}
