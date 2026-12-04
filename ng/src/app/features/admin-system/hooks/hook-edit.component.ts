import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { UgdOption, fillHookForm, smsTemplateEntities, smsTemplatesOf } from './hook-form';
import { Hook, HookEntity, HookEvent, HookForm, HookGrouping, HookTemplate, HooksApi, UgdTemplate, UgdTemplateEntity } from './hooks.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/edithook/:id` (S3-R031). Port of views/system/edithook.html + EditHookController.js. */
@Component({
  selector: 'mifos-hook-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './hook-edit.component.html',
})
export class HookEditComponent implements OnInit {
  @Input() id?: string;
  private readonly api = inject(HooksApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;

  /** The hook, for the breadcrumb (the original never set it, so its breadcrumb entry was empty). */
  hook: Hook | undefined;
  hookId: number | undefined;
  groupings: HookGrouping[] = [];
  ugdTemplateEntities: UgdTemplateEntity[] = [];
  ugdTemplates: UgdOption[] = [];
  /** The SMS template: `[{name, id}]` from the hook, or the option chosen in the select. */
  ugdTemplate: { id?: number } | UgdOption[] = [];
  schemaInputs: unknown[] = [];
  events: HookEvent[] = [];
  showUgdTemplatesDropdown: UgdTemplateEntity[] | false = false;
  allUgdTemplates: UgdTemplate[] | undefined;
  template: HookTemplate | undefined;
  entity: HookEntity | undefined;
  action: string | Record<string, never> | undefined;
  grouping: HookGrouping | undefined;
  filterText: string | undefined;
  formData: HookForm = {};
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.documentTemplates().subscribe((data) => (this.allUgdTemplates = data));
    this.api.get(this.id, true).subscribe((data) => {
      this.hook = data;
      this.formData.name = data.name;
      this.formData.displayName = data.displayName;
      this.formData.isActive = data.isActive;
      this.template = data.templates?.[0];
      this.groupings = data.groupings ?? [];
      if (data.templateId && Array.isArray(this.ugdTemplate)) {
        this.ugdTemplate.push({ name: data.templateName ?? '', id: data.templateId });
      }
      this.events = data.events ?? [];
      this.hookId = data.id;
      this.template?.schema.forEach((s, i) => {
        for (const c of data.config ?? []) {
          if (s.fieldName == c.fieldName) this.schemaInputs[i] = c.fieldValue;
        }
      });
    });
    this.api.documentTemplateEntities().subscribe((data) => (this.ugdTemplateEntities = data.entities));
  }

  resetActions(): void {
    this.action = {};
  }

  addEvent(): void {
    this.events.push({ entityName: this.entity!.name, actionName: this.action as string });
  }

  deleteEvent(index: number): void {
    this.events.splice(index, 1);
  }

  /** The SMS template select shows AngularJS's unknown option while the model matches no option. */
  ugdUnknown(): boolean {
    return this.ugdTemplate != null && !this.ugdTemplates.includes(this.ugdTemplate as UgdOption);
  }

  changeEntity(name: string): void {
    this.ugdTemplate = [];
    this.ugdTemplates = smsTemplatesOf(this.allUgdTemplates, name);
    this.showUgdTemplatesDropdown = smsTemplateEntities(this.ugdTemplateEntities, name, this.template, this.ugdTemplates);
  }

  submit(): void {
    fillHookForm(this.formData, this.template!, this.events, this.ugdTemplate, this.schemaInputs);
    this.api.update(this.hookId, this.formData).subscribe((data) => this.nav.go('/viewhook/' + data.resourceId));
  }
}
