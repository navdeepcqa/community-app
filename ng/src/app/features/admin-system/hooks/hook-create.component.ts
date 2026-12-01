import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/addhook` (S3-R030). Port of views/system/addhook.html + CreateHookController.js. */
@Component({
  selector: 'mifos-hook-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './hook-create.component.html',
})
export class HookCreateComponent extends LegacyScreen implements OnInit {
  ugdTemplate: Any = {};
  templates: Any[] = [];

  ngOnInit(): void {
    this.resourceFactory.templateResource.get().subscribe((data: Any) => (this.allUgdTemplates = data));
    this.resourceFactory.hookTemplateResource.get().subscribe((data: Any) => {
      this.templates = data.templates;
      this.groupings = data.groupings;
      for (const t of data.templates) {
        if (t.name === 'Web') this.template = t;
      }
    });
    this.resourceFactory.templateResource.getTemplateDetails({ resourceType: 'template' }).subscribe((data: Any) => {
      this.ugdTemplateEntities = data.entities;
    });
  }

  changeTemplate(): void {
    this.schemaInputs = [];
    this.changeEntity(this.entity.name);
  }

  submit(): void {
    this.prepare();
    this.resourceFactory.hookResources.save({}, this.formData).subscribe((data: Any) => {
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
