import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { TemplateController, TemplateControllerDeps } from './template.ctrl';

/**
 * `#/templates` (S9-R001). Port of `views/templates/templates.html` + TemplateController.
 */
@Component({
  selector: 'mifos-r-templates',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './templates.html',
})
export class TemplatesComponent extends LegacyScreen {
  protected readonly controllerFn = TemplateController;
  protected readonly controllerDeps = TemplateControllerDeps;
}
