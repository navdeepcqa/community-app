import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * AngularJS `ng-model` trims text input and textarea values by default (`ngTrim`), so the model never holds surrounding
 * spaces and a whitespace-only entry fails `required`. Angular's DefaultValueAccessor does not; this accessor restores
 * the legacy behaviour for text inputs and textareas bound with `formControlName`/`ngModel` (the shown text is left as
 * typed, like AngularJS). Not applied to password, checkbox, radio, number, file, or inputs that have their own
 * accessor (date picker, number format, typeahead, S4's `decimals`). Same parity gap S1 fixed per form (ContextQA case 245).
 */
@Directive({
  selector:
    'input:not([type]):not([mifosDatePop]):not([mifosNumberFormat]):not([ngbTypeahead]):not([mifosDecimals])[formControlName],' +
    'input[type=text]:not([mifosDatePop]):not([mifosNumberFormat]):not([ngbTypeahead]):not([mifosDecimals])[formControlName],' +
    'input:not([type]):not([mifosDatePop]):not([mifosNumberFormat]):not([ngbTypeahead]):not([mifosDecimals])[ngModel],' +
    'input[type=text]:not([mifosDatePop]):not([mifosNumberFormat]):not([ngbTypeahead]):not([mifosDecimals])[ngModel],' +
    'textarea[formControlName],textarea[ngModel]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NgTrimDirective), multi: true }],
})
export class NgTrimDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  private onChange: (v: string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.el.nativeElement.value = value === null || value === undefined ? '' : String(value);
  }

  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.nativeElement.disabled = disabled;
  }

  @HostListener('input')
  onInput(): void {
    this.onChange(this.el.nativeElement.value.trim());
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }
}
