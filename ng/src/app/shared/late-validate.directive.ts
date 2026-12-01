import { Directive, ElementRef, HostListener, booleanAttribute, forwardRef, inject, input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

const NUM = /^([0-9])*([0-9]+(,)[0-9]+)*$/;
const DECIMAL = /^([0-9])*([0-9]+(,)[0-9]+)*([0-9]+(\.)[0-9]+)*$/;

/** Validity the legacy directive sets on blur for the given input text. */
export function lateValidity(text: string, number: boolean, decimal: boolean): boolean {
  let ok = true;
  if (number) {
    ok = NUM.test(text) || text === '';
  }
  if (decimal) {
    ok = DECIMAL.test(text) || text === '';
  }
  return ok;
}

/**
 * Port of app/scripts/directives/LateValidateDirective.js (`late-validate number=… decimal-number=…`): when the field
 * loses focus, flags `nval` ("Must be numeric", shown by `<mifos-form-validate>`) if the text is not a (decimal) number
 * with optional thousands commas. The flag stays until the next blur, like `$setValidity`. Radio/checkbox are ignored.
 */
@Directive({
  selector: '[mifosLateValidate]',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => LateValidateDirective), multi: true }],
})
export class LateValidateDirective implements Validator {
  readonly number = input(false, { transform: booleanAttribute });
  readonly decimalNumber = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private nval = false;
  private control: AbstractControl | null = null;

  validate(control: AbstractControl): ValidationErrors | null {
    this.control = control;
    return this.nval ? { nval: true } : null;
  }

  @HostListener('blur')
  onBlur(): void {
    const type = this.el.nativeElement.type;
    if (type === 'radio' || type === 'checkbox') {
      return;
    }
    this.nval = !lateValidity(this.el.nativeElement.value ?? '', this.number(), this.decimalNumber());
    this.control?.updateValueAndValidity();
  }
}
