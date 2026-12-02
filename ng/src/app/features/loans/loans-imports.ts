import { NumberFormatDirective } from '../organization/number-format.directive';
import { LateValidateDirective } from '../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { NgjsPipe } from '../../shared/ngjs-pipes';
import { StatusLookupPipe } from '../../shared/pipes';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { CollapseDirective, TabDirective, TabsetComponent } from '../../shared/ui-bootstrap';
import { WizardComponent, WzStepComponent } from '../../shared/wizard.component';
import { S3_IMPORTS } from '../admin-system/s3-imports';
import { AsyncTypeaheadDirective } from './async-typeahead.directive';
import { DropdownDirective, DropdownToggleDirective } from './dropdown.directive';
import { UibTabDirective, UibTabsetComponent } from './uib-tabset.component';

/**
 * Everything a ported S6 (loans) template may use: the S3 set, the shared legacy-port pieces of the S4 base (wizard,
 * number-format, ng-trim, late-validate, ng-show+ng-hide, StatusLookup), plus the uib-tabset / dropdown / async
 * typeahead look-alikes that only the loan screens need.
 */
export const LOANS_IMPORTS = [
  ...S3_IMPORTS,
  // AngularJS option values (number:1, string:x, '' placeholder): existing ContextQA cases pick options by value
  ...LEGACY_SELECT,
  // AngularJS ng-options "unknown" option (value `?`) while the model matches no option (S4 shared directive)
  NgOptionsUnknownDirective,
  TabsetComponent,
  TabDirective,
  CollapseDirective,
  StatusLookupPipe,
  NgjsPipe,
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
