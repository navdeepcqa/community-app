import { AbstractControl, FormControl, FormGroup, ValidationErrors } from '@angular/forms';
import { OfficeCommand } from './offices.api';

export type OfficeForm = FormGroup<{
  name: FormControl<string | null>;
  parentId: FormControl<number | null>;
  openingDate: FormControl<Date | string | null>;
  externalId: FormControl<string | null>;
}>;

/** AngularJS ngTrim: text inputs reach the model trimmed (passwords excepted). */
export function ngTrim(value: string | null | undefined): string | null | undefined {
  return typeof value === 'string' ? value.trim() : value;
}

/** `required` as AngularJS evaluated it on a trimmed ng-model: blank or whitespace-only is missing. */
export function requiredTrimmed(control: AbstractControl): ValidationErrors | null {
  const v = control.value;
  return v === null || v === undefined || (typeof v === 'string' && v.trim() === '') ? { required: true } : null;
}

export function createOfficeForm(): OfficeForm {
  return new FormGroup({
    name: new FormControl<string | null>(null, requiredTrimmed),
    parentId: new FormControl<number | null>(null),
    openingDate: new FormControl<Date | string | null>(new Date()),
    externalId: new FormControl<string | null>(null),
  });
}

/**
 * Builds the request body exactly like Create/EditOfficeController.submit(): the form fields that were set
 * (`parentId`, `name`, `externalId`, as AngularJS ng-model only adds touched keys) plus `locale` (the chosen language
 * code), `dateFormat` (the user's date format) and `openingDate` formatted with that format.
 */
export function officeCommand(
  form: OfficeForm,
  opts: { locale: string; dateFormat: string; formatDate: (d: Date | string | null) => string | undefined; includeParent: boolean },
): OfficeCommand {
  const v = form.getRawValue();
  const command: Partial<OfficeCommand> = {};
  if (opts.includeParent && v.parentId !== null && v.parentId !== undefined) {
    command.parentId = v.parentId;
  }
  if (v.name !== null && v.name !== undefined) {
    command.name = ngTrim(v.name) as string;
  }
  if (v.externalId !== null && v.externalId !== undefined) {
    command.externalId = ngTrim(v.externalId) as string;
  }
  command.locale = opts.locale;
  command.dateFormat = opts.dateFormat;
  command.openingDate = opts.formatDate(v.openingDate) as string;
  return command as OfficeCommand;
}
