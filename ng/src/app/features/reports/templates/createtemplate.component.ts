import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../../products/legacy-screen';
import { REPORT_IMPORTS } from '../reports-ui';
import { CreateTemplateController, CreateTemplateControllerDeps } from './create-template.ctrl';

/**
 * `#/createtemplate` (S9-R002). Port of `views/templates/createtemplate.html` + CreateTemplateController.
 */
@Component({
  selector: 'mifos-r-createtemplate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: REPORT_IMPORTS,
  templateUrl: './createtemplate.html',
})
export class CreatetemplateComponent extends LegacyScreen {
  protected readonly controllerFn = CreateTemplateController;
  protected readonly controllerDeps = CreateTemplateControllerDeps;
}
