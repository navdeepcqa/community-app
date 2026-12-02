import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';

/**
 * Port of the legacy `number-format` attribute (directives/NumberFormatDirective.js): the model holds the digits with
 * the locale's decimal separator and no grouping ("12345.5"); the input shows them grouped through the AngularJS
 * `number` filter ("12,345.5"), re-formatted after each keystroke.
 */
@Directive({
  selector: 'input[mifosNumberFormat]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumberFormatDirective), multi: true }],
})
export class NumberFormatDirective implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly bridge = inject(LegacyBridgeService);
  private onChange: (v: string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  private decimalSep(): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const locale = this.bridge.get<any>('$locale');
    return locale?.NUMBER_FORMATS?.DECIMAL_SEP ?? '.';
  }

  private format(value: number, fractionLength?: number): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const $filter = this.bridge.get<any>('$filter');
    if ($filter) {
      return $filter('number')(value, fractionLength);
    }
    return value.toLocaleString('en-US', fractionLength === undefined ? {} : { minimumFractionDigits: fractionLength, maximumFractionDigits: fractionLength });
  }

  writeValue(value: unknown): void {
    if (value === null || value === undefined || value === '') {
      this.el.nativeElement.value = '';
      return;
    }
    const text = String(value).replace(this.decimalSep(), '.');
    const fraction = (text.split('.')[1] || '').length;
    this.el.nativeElement.value = this.format(Number(text), fraction);
  }

  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  @HostListener('input')
  onInput(): void {
    const sep = this.decimalSep();
    const raw = this.el.nativeElement.value;
    if (!raw) {
      this.onChange(null);
      return;
    }
    const index = raw.indexOf(sep);
    let decimal = raw;
    let fraction = '';
    let fractionLength: number | undefined;
    if (index >= 0) {
      decimal = raw.substring(0, index);
      fraction = raw.substring(index + 1);
      fractionLength = index !== raw.length - 1 ? fraction.length : 0;
    }
    decimal = decimal.replace(/[^0-9]/g, '');
    fraction = fraction.replace(/[^0-9]/g, '');
    const result = fraction.length > 0 ? decimal + sep + fraction : decimal;
    this.onChange(result);
    const shown = this.format(+(decimal + '.' + fraction), fractionLength);
    queueMicrotask(() => {
      this.el.nativeElement.value = index === raw.length - 1 ? shown + sep : shown;
    });
  }

  @HostListener('blur')
  onBlur(): void {
    this.onTouched();
  }
}
