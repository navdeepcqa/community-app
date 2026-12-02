import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { SAVINGS_IMPORTS } from '../savings-imports';
import { CreateGSIMAccountController, CreateGSIMAccountControllerDeps } from './create-gsimaccount.ctrl';

/**
 * `#/new_gsim_application/:groupId` (S7-R009). Port of `views/savings/gsimapplication.html` + CreateGSIMAccountController.
 */
@Component({
  selector: 'mifos-v-savings-gsimapplication',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: SAVINGS_IMPORTS,
  templateUrl: './gsimapplication.html',
})
export class GsimapplicationComponent extends LegacyScreen {
  protected readonly controllerFn = CreateGSIMAccountController;
  protected readonly controllerDeps = CreateGSIMAccountControllerDeps;
}
