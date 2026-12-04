import { Directive, forwardRef, input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

/**
 * Length limit that only validates (error key `maxlength`), like the original `ng-maxlength`: unlike Angular's
 * `maxlength`, it does not write the HTML `maxlength` attribute, so users can type past the limit and see the message.
 */
@Directive({
  selector: '[mifosMaxLength]',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => MaxLengthValidatorDirective), multi: true }],
})
export class MaxLengthValidatorDirective implements Validator {
  readonly mifosMaxLength = input<number | string | null | undefined>();

  validate(control: AbstractControl): ValidationErrors | null {
    const max = Number(this.mifosMaxLength());
    const value: unknown = control.value;
    if (value === null || value === undefined || value === '' || isNaN(max) || max < 0) {
      return null;
    }
    const length = String(value).length;
    return length > max ? { maxlength: { requiredLength: max, actualLength: length } } : null;
  }
}
