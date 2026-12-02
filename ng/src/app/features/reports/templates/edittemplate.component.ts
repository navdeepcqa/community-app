import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { EditTemplateController, EditTemplateControllerDeps } from './edit-template.ctrl';

/**
 * `#/edittemplate/:id` (S9-R004). Port of `views/templates/edittemplate.html` + EditTemplateController.
 */
@Component({
  selector: 'mifos-r-edittemplate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './edittemplate.html',
})
export class EdittemplateComponent extends LegacyScreen {
  protected readonly controllerFn = EditTemplateController;
  protected readonly controllerDeps = EditTemplateControllerDeps;
}
