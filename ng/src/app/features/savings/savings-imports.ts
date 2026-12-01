import { PRODUCT_IMPORTS } from '../products/product-imports';
import { DropdownDirective, DropdownToggleDirective } from './legacy-dropdown';
import { TAB_IMPORTS } from './legacy-tabs';
import { CollapseDirective, NgjsResourceUrlPipe, TypeaheadDirective } from './legacy-widgets';

/** Everything the ported S7 (savings, deposits, shares, transfers) templates use: the S4 set plus UIB tabs, dropdown, collapse and typeahead. */
export const SAVINGS_IMPORTS = [...PRODUCT_IMPORTS, ...TAB_IMPORTS, DropdownDirective, DropdownToggleDirective, CollapseDirective, TypeaheadDirective, NgjsResourceUrlPipe];
