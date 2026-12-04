import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { quiet } from '../reports-common';
import { TemplateFormBase, defaultMapper } from './template-form';

/**
 * `#/createtemplate` (S9-R002). Port of `views/templates/createtemplate.html` + CreateTemplateController: GET
 * /templates/template, entity/type/name, key panels, mapper rows, ngx-editor text (D4), POST /templates, then
 * `#/viewtemplate/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-createtemplate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './createtemplate.html',
})
export class CreatetemplateComponent extends TemplateFormBase implements OnInit {
  oneAtATime = 'true';

  ngOnInit(): void {
    quiet(this.api.details(), (data) => {
      this.template = data;
      this.advanceOption = 'false';
      this.oneAtATime = 'true';
      this.formData.entity = data.entities?.[0]?.id;
      this.formData.type = data.types?.[0]?.id;
      this.templateKeyEntity = 'Client';
      this.clientKeys();
      this.mappers.push(defaultMapper('client'));
    });
  }

  protected clientKeys(): void {
    this.templateEntity = this.clientGroups();
    this.editor()?.setData('');
  }

  protected loanKeys(): void {
    this.editor()?.setData('');
    this.templateEntity = this.loanGroups();
  }

  submit(): void {
    quiet(this.api.create(this.body()), (data) => this.nav.go('/viewtemplate/' + data.resourceId));
  }
}
