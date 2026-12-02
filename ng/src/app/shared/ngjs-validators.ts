import { Directive, forwardRef, input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

/**
 * AngularJS `ng-maxlength` / `ng-minlength`: validation only. Angular's `maxlength` directive also writes the HTML
 * `maxlength` attribute, which stops the user from typing — the legacy inputs let users type and showed a message.
 * Error keys match the legacy `$error` keys (`maxlength`, `minlength`).
 */
@Directive({
  selector: '[ngjsMaxlength]',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => NgjsMaxlengthDirective), multi: true }],
})
export class NgjsMaxlengthDirective implements Validator {
  readonly ngjsMaxlength = input<number | string | null | undefined>();
  validate(control: AbstractControl): ValidationErrors | null {
    const max = Number(this.ngjsMaxlength());
    const value = control.value;
    if (value === null || value === undefined || value === '' || isNaN(max) || max < 0) {
      return null;
    }
    return String(value).length > max ? { maxlength: { requiredLength: max, actualLength: String(value).length } } : null;
  }
}

@Directive({
  selector: '[ngjsMinlength]',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => NgjsMinlengthDirective), multi: true }],
})
export class NgjsMinlengthDirective implements Validator {
  readonly ngjsMinlength = input<number | string | null | undefined>();
  validate(control: AbstractControl): ValidationErrors | null {
    const min = Number(this.ngjsMinlength());
    const value = control.value;
    if (value === null || value === undefined || value === '' || isNaN(min)) {
      return null;
    }
    return String(value).length < min ? { minlength: { requiredLength: min, actualLength: String(value).length } } : null;
  }
}
