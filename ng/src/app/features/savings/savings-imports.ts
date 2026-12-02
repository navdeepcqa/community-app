import { PRODUCT_IMPORTS } from '../products/product-imports';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { DropdownDirective, DropdownToggleDirective } from './legacy-dropdown';
import { TAB_IMPORTS } from './legacy-tabs';
import { CollapseDirective, NgjsResourceUrlPipe, TypeaheadDirective } from './legacy-widgets';

/**
 * Everything the ported S7 (savings, deposits, shares, transfers) templates use: the S4 set, AngularJS-format
 * `<select>` option values (`LEGACY_SELECT`: `number:1`, `string:x`, `''` placeholder — existing ContextQA cases pick
 * options by value) and the S7 UIB ports (tabs, dropdown, collapse, typeahead, iframe URL).
 */
export const SAVINGS_IMPORTS = [...PRODUCT_IMPORTS, ...LEGACY_SELECT, ...TAB_IMPORTS, DropdownDirective, DropdownToggleDirective, CollapseDirective, TypeaheadDirective, NgjsResourceUrlPipe];
