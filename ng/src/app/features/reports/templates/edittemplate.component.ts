import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { quiet } from '../reports-common';
import { TemplateFormBase } from './template-form';

/**
 * `#/edittemplate/:id` (S9-R004). Port of `views/templates/edittemplate.html` + EditTemplateController: GET
 * /templates/:id/template fills the form (entity/type matched by name, mappers, editor text), PUT /templates/:id,
 * then `#/viewtemplate/<resourceId>`.
 */
@Component({
  selector: 'mifos-r-edittemplate',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './edittemplate.html',
})
export class EdittemplateComponent extends TemplateFormBase implements OnInit {
  readonly id = input<string | null>(null);
  templateId: number | undefined;

  ngOnInit(): void {
    quiet(this.api.details(this.id()), (data) => {
      const t = data.template ?? ({} as NonNullable<typeof data.template>);
      this.template = data;
      this.templateId = t.id;
      this.advanceOption = 'false';
      const entity = (data.entities ?? []).find((e) => e.name == t.entity);
      if (entity) this.formData.entity = entity.id;
      const type = (data.types ?? []).find((e) => e.name == t.type);
      if (type) this.formData.type = type.id;
      this.templateKeyEntity = t.entity ?? '';
      this.formData.name = t.name;
      this.formData.text = t.text;
      (t.mappers ?? []).forEach((m, i) =>
        this.mappers.push({
          mappersorder: m.mapperorder ?? 0,
          mapperskey: m.mapperkey ?? '',
          mappersvalue: m.mappervalue ?? '',
          defaultAddIcon: i == 0 ? 'true' : 'false',
        }),
      );
      if (t.entity == 'client') {
        this.clientKeys();
      } else if (t.entity == 'loan') {
        this.loanKeys();
      }
      this.editor()?.insertHtml(t.text ?? '');
    });
  }

  protected clientKeys(): void {
    this.templateEntity = this.clientGroups();
    if (this.templateKeyEntity != 'client') {
      this.editor()?.setData('');
    }
  }

  protected loanKeys(): void {
    this.templateEntity = this.loanGroups();
    if (this.templateKeyEntity != 'loan') {
      this.editor()?.setData('');
    }
  }

  submit(): void {
    quiet(this.api.update(this.id() ?? '', this.body()), (data) => this.nav.go('/viewtemplate/' + data.resourceId));
  }
}
