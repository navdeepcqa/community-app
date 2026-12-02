import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { JournalEntryController, JournalEntryControllerDeps } from './journal-entry.ctrl';

/**
 * `#/journalentry` (S8-R008). Port of `views/accounting/journalentry_posting.html` + JournalEntryController.
 */
@Component({
  selector: 'mifos-a-journalentry-posting',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './journalentry-posting.html',
})
export class JournalentryPostingComponent extends LegacyScreen {
  protected readonly controllerFn = JournalEntryController;
  protected readonly controllerDeps = JournalEntryControllerDeps;
}
