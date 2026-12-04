import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * `decimals` (directives/DecimalDirective.js): the model is the parsed float (undefined, and the input cleared, when
 * the text is not a number); the input shows the model when it is >= 0 and re-shows the float on change.
 */
@Directive({
  selector: 'input[mifosDecimals]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DecimalsDirective), multi: true }],
})
export class DecimalsDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private onChange: (v: number | undefined) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    if (value != null && Number(value) >= 0) {
      this.el.nativeElement.value = String(value);
    }
  }

  registerOnChange(fn: (v: number | undefined) => void): void {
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
    const f = parseFloat(this.el.nativeElement.value);
    if (isNaN(f)) {
      this.el.nativeElement.value = '';
      this.onChange(undefined);
    } else {
      this.onChange(f);
    }
  }

  @HostListener('change')
  onChangeEvent(): void {
    const f = parseFloat(this.el.nativeElement.value);
    this.el.nativeElement.value = isNaN(f) ? '' : String(f);
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }
}
