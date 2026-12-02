import { PRODUCT_IMPORTS } from '../products/product-imports';
import { SAVINGS_SELECT } from './legacy-select-unknown';
import { DropdownDirective, DropdownToggleDirective } from './legacy-dropdown';
import { TAB_IMPORTS } from './legacy-tabs';
import { CollapseDirective, NgjsResourceUrlPipe, TypeaheadDirective } from './legacy-widgets';

/**
 * Everything the ported S7 (savings, deposits, shares, transfers) templates use: the S4 set, AngularJS-format
 * `<select>` option values (S2's `LEGACY_SELECT` plus AngularJS's automatic `?` unknown option: `SAVINGS_SELECT` —
 * existing ContextQA cases pick options by value) and the S7 UIB ports (tabs, dropdown, collapse, typeahead, iframe URL).
 */
export const SAVINGS_IMPORTS = [...PRODUCT_IMPORTS, ...SAVINGS_SELECT, ...TAB_IMPORTS, DropdownDirective, DropdownToggleDirective, CollapseDirective, TypeaheadDirective, NgjsResourceUrlPipe];
