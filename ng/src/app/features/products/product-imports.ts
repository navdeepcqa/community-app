import { CommonModule } from '@angular/common';
import { Directive, ElementRef, HostListener, Pipe, PipeTransform, effect, forwardRef, inject, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { EmptyHrefDirective } from '../../shared/empty-href.directive';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { LateValidateDirective } from '../../shared/late-validate.directive';
import { NgjsFilterPipe } from '../../shared/ngjs-filter.pipe';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe } from '../../shared/pipes';
import { WizardComponent, WzStepComponent } from '../../shared/wizard.component';
import { NumberFormatDirective } from '../organization/number-format.directive';
import { ModalTemplateDirective } from './legacy-screen';

/** Port of directives/AutofocusDirective.js (`ng-autofocus="expr"`): focuses the element when the value becomes true. */
@Directive({ selector: '[mifosAutofocus]', standalone: true })
export class AutofocusDirective {
  readonly mifosAutofocus = input<unknown>(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      if (this.mifosAutofocus() === true) {
        setTimeout(() => this.el.nativeElement.focus());
      }
    });
  }
}

/**
 * Port of directives/DecimalDirective.js (`decimals`): the model is the parsed float (or undefined when the text is not
 * a number, and the input is cleared); the input shows the model when it is >= 0 and re-shows the float on change.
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

/**
 * AngularJS text inputs trim the value before it reaches the model (`ng-trim` defaults to true; not for password):
 * typing " abc " stores "abc" while the input keeps showing what was typed. Angular's DefaultValueAccessor does not
 * trim, so text inputs of the ported screens use this accessor instead.
 */
@Directive({
  selector:
    'input:not([type=checkbox]):not([type=radio]):not([type=number]):not([type=password]):not([type=file]):not([mifosDatePop]):not([mifosNumberFormat]):not([mifosDecimals])[ngModel],textarea[ngModel]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TrimValueAccessor), multi: true }],
})
export class TrimValueAccessor implements ControlValueAccessor {
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
  private onChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.el.nativeElement.value = value === null || value === undefined ? '' : String(value);
  }

  registerOnChange(fn: (v: string) => void): void {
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

/** `(key, value) in object` of ng-repeat: the object's own entries in insertion order (Angular's keyvalue sorts). */
@Pipe({ name: 'ngjsEntries', standalone: true, pure: false })
export class NgjsEntriesPipe implements PipeTransform {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(obj: any): { key: string; value: any }[] {
    return obj ? Object.keys(obj).map((key) => ({ key, value: obj[key] })) : [];
  }
}

/** `dir-paginate … | itemsPerPage: n`: the items of the current page (1-based), as dirPagination shows them. */
@Pipe({ name: 'ngjsPage', standalone: true, pure: false })
export class NgjsPagePipe implements PipeTransform {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(list: any, perPage: number, page: number): any[] {
    if (!Array.isArray(list)) {
      return [];
    }
    const n = Number(perPage) || list.length;
    const p = Math.max(1, Number(page) || 1);
    return list.slice((p - 1) * n, p * n);
  }
}

/** Everything the ported product templates use. */
export const PRODUCT_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  NgjsFilterPipe,
  NgjsEntriesPipe,
  NgjsPagePipe,
  DateFormatPipe,
  ApiValidateComponent,
  FormValidateComponent,
  HasPermissionDirective,
  ChosenDirective,
  DatePopDirective,
  NumberFormatDirective,
  LateValidateDirective,
  AutofocusDirective,
  DecimalsDirective,
  TrimValueAccessor,
  WizardComponent,
  WzStepComponent,
  ModalTemplateDirective,
  PaginationComponent,
  EmptyHrefDirective,
  ShowHideDirective,
];
