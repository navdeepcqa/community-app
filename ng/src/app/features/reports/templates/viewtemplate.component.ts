import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { ViewTemplateController, ViewTemplateControllerDeps } from './view-template.ctrl';

/**
 * `#/viewtemplate/:id` (S9-R003). Port of `views/templates/viewtemplate.html` + ViewTemplateController.
 */
@Component({
  selector: 'mifos-r-viewtemplate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './viewtemplate.html',
})
export class ViewtemplateComponent extends LegacyScreen {
  protected readonly controllerFn = ViewTemplateController;
  protected readonly controllerDeps = ViewTemplateControllerDeps;
}
