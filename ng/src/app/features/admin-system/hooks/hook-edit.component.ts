import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/edithook/:id` (S3-R031). Port of views/system/edithook.html + EditHookController.js. */
@Component({
  selector: 'mifos-hook-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './hook-edit.component.html',
})
export class HookEditComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  hook: Any;
  @Input() id?: string;
  ugdTemplate: Any = [];
  hookId: Any;

  ngOnInit(): void {
    this.template = {};
    this.resourceFactory.templateResource.get().subscribe((data: Any) => (this.allUgdTemplates = data));
    this.resourceFactory.hookResources.get({ hookId: this.id, template: 'true' }).subscribe((data: Any) => {
      this.formData.name = data.name;
      this.formData.displayName = data.displayName;
      this.formData.isActive = data.isActive;
      this.template = data.templates[0];
      this.groupings = data.groupings;
      if (data.templateId) {
        this.ugdTemplate.push({ name: data.templateName, id: data.templateId });
      }
      this.events = data.events;
      this.hookId = data.id;
      this.template.schema.forEach((s: Any, i: number) => {
        for (const c of data.config ?? []) {
          if (s.fieldName == c.fieldName) this.schemaInputs[i] = c.fieldValue;
        }
      });
    });
    this.resourceFactory.templateResource.getTemplateDetails({ resourceType: 'template' }).subscribe((data: Any) => {
      this.ugdTemplateEntities = data.entities;
    });
  }

  submit(): void {
    this.prepare();
    this.resourceFactory.hookResources.update({ hookId: this.hookId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewhook/' + data.resourceId);
    });
  }
  ugdTemplateEntities: Any[] = [];
  ugdTemplates: Any[] = [];
  groupings: Any[] = [];
  schemaInputs: Any[] = [];
  events: Any[] = [];
  showUgdTemplatesDropdown: Any = false;
  allUgdTemplates: Any;
  template: Any;
  entity: Any;
  action: Any;
  grouping: Any;
  filterText: Any;
  formData: Any = {};

  resetActions(): void {
    this.action = {};
  }

  addEvent(): void {
    this.events.push({ entityName: this.entity.name, actionName: this.action });
  }

  deleteEvent(index: number): void {
    this.events.splice(index, 1);
  }

  changeEntity(name: string): void {
    this.ugdTemplate = [];
    this.ugdTemplates = [];
    for (const t of this.allUgdTemplates) {
      if (t.entity === name.toLowerCase() && t.type === 'SMS') {
        this.ugdTemplates.push({ name: t.name, id: t.id });
      }
    }
    this.showUgdTemplatesDropdown = this.ugdTemplateEntities.filter(
      (entity: Any) => entity.name === name.toLowerCase() && this.template.name === 'SMS Bridge' && this.ugdTemplates.length > 0,
    );
  }

  /** Fills `formData` like the legacy submit. */
  protected prepare(): void {
    this.formData.name = this.template.name;
    this.formData.config = {};
    this.formData.events = this.events;
    if (this.ugdTemplate !== null) {
      this.formData.templateId = this.ugdTemplate.id;
    }
    if (this.template.schema.length > 0) {
      this.template.schema.forEach((s: Any, i: number) => {
        this.formData.config[s.fieldName] = this.schemaInputs[i];
      });
    }
  }
}
