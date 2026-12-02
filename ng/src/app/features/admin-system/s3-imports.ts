import { JsonPipe, LowerCasePipe, NgClass, NgFor, NgIf, NgStyle, NgSwitch, NgSwitchCase, NgSwitchDefault, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NGJS_PIPES } from '../../shared/ngjs-pipes';
import { NgjsMaxlengthDirective, NgjsMinlengthDirective } from '../../shared/ngjs-validators';
import { PaginationComponent } from '../../shared/pagination.component';
import { DateFormatPipe, DotRemovePipe, PrettifyDataTableColumnPipe } from '../../shared/pipes';

/** Everything a ported S3 template may use (template-driven forms, legacy directives, AngularJS filter pipes). */
export const S3_IMPORTS = [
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
  // AngularJS option values (number:1, string:x, '' placeholder, '?') — existing ContextQA cases select by value
  ...LEGACY_SELECT,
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
  ...NGJS_PIPES,
  NgjsMaxlengthDirective,
  NgjsMinlengthDirective,
];
