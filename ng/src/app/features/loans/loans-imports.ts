import { JsonPipe, LowerCasePipe, NgClass, NgFor, NgIf, NgStyle, NgSwitch, NgSwitchCase, NgSwitchDefault, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { LateValidateDirective } from '../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { FORMAT_PIPES } from '../../shared/format/format.pipes';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe, DotRemovePipe, PrettifyDataTableColumnPipe, StatusLookupPipe } from '../../shared/pipes';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { CollapseDirective, TabDirective, TabsetComponent } from '../../shared/ui-bootstrap';
import { WizardComponent, WzStepComponent } from '../../shared/wizard.component';
import { AsyncTypeaheadDirective } from './async-typeahead.directive';
import { DropdownDirective, DropdownToggleDirective } from './dropdown.directive';
import { UibTabDirective, UibTabsetComponent } from './uib-tabset.component';
import { PlainElementsDirective } from '../../shared/plain-elements.directive';
import { NumberFormatDirective } from '../../shared/number-format.directive';

/**
 * Everything the loan screen templates use: Angular common/forms, translations, the shared Bootstrap 3 / AngularJS
 * look-alike directives (select option values, ng-options unknown option, Chosen, date picker, wizard, tabs, collapse,
 * number-format, ng-trim, late-validate, ng-show+ng-hide), the AngularJS-identical formatting pipes, plus the
 * uib-tabset / dropdown / async typeahead pieces only the loan screens need.
 */
export const LOANS_IMPORTS = [
  PlainElementsDirective,
  NgIf,
  NgFor,
  NgClass,
  NgStyle,
  NgSwitch,
  NgSwitchCase,
  NgSwitchDefault,
  JsonPipe,
  UpperCasePipe,
  LowerCasePipe,
  FormsModule,
  TranslatePipe,
  ApiValidateComponent,
  ChosenDirective,
  DatePopDirective,
  FormValidateComponent,
  HasPermissionDirective,
  PaginationComponent,
  DateFormatPipe,
  DotRemovePipe,
  PrettifyDataTableColumnPipe,
  ...FORMAT_PIPES,
  // AngularJS option values (number:1, string:x, '' placeholder): existing ContextQA cases pick options by value
  ...LEGACY_SELECT,
  // AngularJS ng-options "unknown" option (value `?`) while the model matches no option
  NgOptionsUnknownDirective,
  TabsetComponent,
  TabDirective,
  CollapseDirective,
  StatusLookupPipe,
  NumberFormatDirective,
  NgTrimDirective,
  LateValidateDirective,
  ShowHideDirective,
  AsyncTypeaheadDirective,
  UibTabsetComponent,
  UibTabDirective,
  DropdownDirective,
  DropdownToggleDirective,
  WizardComponent,
  WzStepComponent,
];
