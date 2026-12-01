import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { CreateSelfServiceUserController, CreateSelfServiceUserControllerDeps } from './create-self-service-user.ctrl';

/**
 * `#/selfservice/createuser/:clientId` (S9-R023). Port of `views/selfservice/createuser.html` + CreateSelfServiceUserController.
 */
@Component({
  selector: 'mifos-r-createuser',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './createuser.html',
})
export class CreateuserComponent extends LegacyScreen {
  protected readonly controllerFn = CreateSelfServiceUserController;
  protected readonly controllerDeps = CreateSelfServiceUserControllerDeps;
}
