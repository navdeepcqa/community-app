import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { EmptyHrefDirective } from '../../shared/empty-href.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { InitialCheckedDirective } from '../../shared/initial-checked.directive';
import { LateValidateDirective } from '../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { FORMAT_PIPES } from '../../shared/format/format.pipes';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { SelectUnknownDirective } from '../../shared/select-unknown.directive';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { WizardComponent, WzStepComponent } from '../../shared/wizard.component';
import { SelectSameValueGuardDirective } from './legacy-select-guard';
import { DropdownDirective, DropdownToggleDirective } from '../../shared/dropdown.directive';
import { TAB_IMPORTS } from './legacy-tabs';
import { CollapseDirective, NgjsResourceUrlPipe, TypeaheadDirective } from './legacy-widgets';
import { PlainElementsDirective } from '../../shared/plain-elements.directive';
import { NumberFormatDirective } from '../../shared/number-format.directive';

/**
 * Everything the savings templates use (savings, deposits, GSIM, shares, standing instructions, transfers):
 * - Angular forms, translation and the shared helpers (date picker, validation messages, permissions, Chosen);
 * - the AngularJS-format `<select>` option values (LEGACY_SELECT: `number:1`, `string:x`), the ngOptions `?` unknown
 *   option (NgOptionsUnknownDirective) and the plain-select `? hashKey ?` unknown option (SelectUnknownDirective);
 * - a guard that ignores `change` events for the already-selected option, like ngModel;
 * - the UI Bootstrap ports of this module (tabs, dropdown, collapse, typeahead, iframe URL).
 */
export const SAVINGS_IMPORTS = [
  PlainElementsDirective,
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  ...FORMAT_PIPES,
  ApiValidateComponent,
  FormValidateComponent,
  HasPermissionDirective,
  ChosenDirective,
  DatePopDirective,
  NumberFormatDirective,
  LateValidateDirective,
  InitialCheckedDirective,
  WizardComponent,
  WzStepComponent,
  ShowHideDirective,
  // AngularJS behaviours: `<a href="">` does not navigate; ng-model trims text input.
  EmptyHrefDirective,
  NgTrimDirective,
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
  SelectUnknownDirective,
  SelectSameValueGuardDirective,
  ...TAB_IMPORTS,
  DropdownDirective,
  DropdownToggleDirective,
  CollapseDirective,
  TypeaheadDirective,
  NgjsResourceUrlPipe,
];
