import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { AccCoaController, AccCoaControllerDeps } from './acc-coa.ctrl';

/**
 * `#/accounting_coa` (S8-R002). Port of `views/accounting/accounting_coa.html` + AccCoaController.
 */
@Component({
  selector: 'mifos-a-accounting-coa',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting-coa.html',
})
export class AccountingCoaComponent extends LegacyScreen {
  protected readonly controllerFn = AccCoaController;
  protected readonly controllerDeps = AccCoaControllerDeps;

  /** `$root` in the legacy view = `$rootScope` (the tree's selected account id lives in `$root.tempNodeID`). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get $root(): any {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.bridge.get<any>('$rootScope');
  }
}
