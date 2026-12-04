import { CommonModule } from '@angular/common';
import { Directive, ElementRef, OnInit, effect, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { EmptyHrefDirective } from '../../shared/empty-href.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { LateValidateDirective } from '../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { NgjsEntriesPipe, NgjsPagePipe, NgjsPipe } from '../../shared/ngjs-pipes';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe } from '../../shared/pipes';
import { SelectUnknownDirective } from '../../shared/select-unknown.directive';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { CollapseDirective } from '../../shared/ui-bootstrap';
import { NumberFormatDirective } from '../organization/number-format.directive';
import { AccTreeviewComponent } from './acc-treeview.component';

/**
 * `ng-init="row.x = expr"` on an element inside an `ng-repeat` row (the frequent-posting debit/credit selects): runs
 * once when the element is created, before the row is first shown, like the legacy pre-link evaluation.
 * Usage: `(mifosInit)="row.x = …"`.
 */
@Directive({ selector: '[mifosInit]', standalone: true })
export class InitDirective implements OnInit {
  readonly mifosInit = output<void>();

  ngOnInit(): void {
    this.mifosInit.emit();
  }
}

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
 * Everything the accounting templates use: Angular common/forms, translations, the shared Bootstrap 3 / AngularJS
 * look-alike directives (select option values, ng-options and plain-select unknown options, Chosen, date picker,
 * collapse, number-format, ng-trim, late-validate, empty href, ng-show+ng-hide), the AngularJS-identical `ngjs` pipes,
 * plus the `ng-init` assignment, autofocus and the chart-of-accounts tree.
 */
export const ACCOUNTING_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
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
  NgTrimDirective,
  PaginationComponent,
  EmptyHrefDirective,
  ShowHideDirective,
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
  CollapseDirective,
  SelectUnknownDirective,
  InitDirective,
  AccTreeviewComponent,
];

/** `<select ng-options>` equality: an undefined or null model selects the empty option (`[ngValue]="null"`). */
export const optionEq = (a: unknown, b: unknown): boolean => a === b || (a == null && b == null);
