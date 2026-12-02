import { CommonModule } from '@angular/common';
import { Directive, ElementRef, HostListener, effect, forwardRef, inject, input } from '@angular/core';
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
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgjsEntriesPipe, NgjsPagePipe, NgjsPipe } from '../../shared/ngjs-pipes';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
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

/** Everything the ported product templates use. */
export const PRODUCT_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  NgjsPipe,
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
  NgTrimDirective,
  WizardComponent,
  WzStepComponent,
  ModalTemplateDirective,
  PaginationComponent,
  EmptyHrefDirective,
  ShowHideDirective,
  // AngularJS option values (`number:1`, `string:x`, `?`), which existing ContextQA cases select by (S2 fix).
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
];
