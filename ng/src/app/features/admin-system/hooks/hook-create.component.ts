import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { UgdOption, fillHookForm, smsTemplateEntities, smsTemplatesOf } from './hook-form';
import { HookEntity, HookEvent, HookForm, HookGrouping, HookTemplate, HooksApi, UgdTemplate, UgdTemplateEntity } from './hooks.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/addhook` (S3-R030). Port of views/system/addhook.html + CreateHookController.js. */
@Component({
  selector: 'mifos-hook-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './hook-create.component.html',
})
export class HookCreateComponent implements OnInit {
  private readonly api = inject(HooksApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;

  templates: HookTemplate[] = [];
  groupings: HookGrouping[] = [];
  ugdTemplateEntities: UgdTemplateEntity[] = [];
  ugdTemplates: UgdOption[] = [];
  /** The chosen SMS template (`{}` until one is chosen, `[]` after the entity changes, as in the legacy controller). */
  ugdTemplate: { id?: number } | UgdOption[] = {};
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
    this.api.template().subscribe((data) => {
      this.templates = data.templates;
      this.groupings = data.groupings;
      for (const t of data.templates) {
        if (t.name === 'Web') this.template = t;
      }
    });
    this.api.documentTemplateEntities().subscribe((data) => (this.ugdTemplateEntities = data.entities));
  }

  changeTemplate(): void {
    this.schemaInputs = [];
    this.changeEntity(this.entity!.name);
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
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewhook/' + data.resourceId));
  }
}
