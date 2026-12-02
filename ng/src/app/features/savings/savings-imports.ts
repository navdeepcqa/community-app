import { PRODUCT_IMPORTS } from '../products/product-imports';
import { SelectUnknownDirective } from '../../shared/select-unknown.directive';
import { SelectSameValueGuardDirective } from './legacy-select-guard';
import { DropdownDirective, DropdownToggleDirective } from './legacy-dropdown';
import { TAB_IMPORTS } from './legacy-tabs';
import { CollapseDirective, NgjsResourceUrlPipe, TypeaheadDirective } from './legacy-widgets';

/**
 * Everything the ported S7 (savings, deposits, shares, transfers) templates use:
 * - the S4 set, which already carries the shared AngularJS-format `<select>` option values (LEGACY_SELECT) and the
 *   ngOptions `?` unknown option (NgOptionsUnknownDirective);
 * - the plain-select `? hashKey ?` unknown option (SelectUnknownDirective, opt-in `mifosSelectUnknown`, from S8);
 * - a guard that ignores `change` events for the already-selected option, like ngModel;
 * - the S7 UI Bootstrap ports (tabs, dropdown, collapse, typeahead, iframe URL).
 */
export const SAVINGS_IMPORTS = [...PRODUCT_IMPORTS, SelectUnknownDirective, SelectSameValueGuardDirective, ...TAB_IMPORTS, DropdownDirective, DropdownToggleDirective, CollapseDirective, TypeaheadDirective, NgjsResourceUrlPipe];
