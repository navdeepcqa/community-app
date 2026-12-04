import { HookEvent, HookForm, HookTemplate, UgdTemplate, UgdTemplateEntity } from './hooks.api';

/** An SMS template offered for the chosen entity. */
export interface UgdOption {
  id: number;
  name: string;
}

/** `changeEntity(name)`: the SMS templates of an entity. */
export function smsTemplatesOf(all: UgdTemplate[] | undefined, entityName: string): UgdOption[] {
  const options: UgdOption[] = [];
  for (const t of all ?? []) {
    if (t.entity === entityName.toLowerCase() && t.type === 'SMS') {
      options.push({ name: t.name, id: t.id });
    }
  }
  return options;
}

/** Whether the SMS template select shows: the entity has SMS templates and the hook template is "SMS Bridge". */
export function smsTemplateEntities(
  entities: UgdTemplateEntity[],
  entityName: string,
  template: HookTemplate | undefined,
  options: UgdOption[],
): UgdTemplateEntity[] {
  return entities.filter((e) => e.name === entityName.toLowerCase() && template?.name === 'SMS Bridge' && options.length > 0);
}

/** Fills the hook body like the legacy submit: template name, config from the schema inputs, events, SMS template. */
export function fillHookForm(
  formData: HookForm,
  template: HookTemplate,
  events: HookEvent[],
  ugdTemplate: { id?: number } | UgdOption[] | null,
  schemaInputs: unknown[],
): void {
  formData.name = template.name;
  const config: Record<string, unknown> = {};
  formData.config = config;
  formData.events = events;
  if (ugdTemplate !== null) {
    formData.templateId = Array.isArray(ugdTemplate) ? undefined : ugdTemplate.id;
  }
  template.schema.forEach((s, i) => {
    config[s.fieldName] = schemaInputs[i];
  });
}
