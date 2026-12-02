import { Directive, OnInit, output } from '@angular/core';
import { SelectUnknownDirective } from '../../shared/select-unknown.directive';
import { CollapseDirective } from '../../shared/ui-bootstrap';
import { PRODUCT_IMPORTS } from '../products/product-imports';
import { AccTreeviewComponent } from './acc-treeview.component';

/**
 * `ng-init="row.x = expr"` on an element inside an `ng-repeat` row (the frequent-posting debit/credit selects): runs
 * once when the element is created, before the row is first shown, like the legacy pre-link evaluation. The shared
 * converter only handles `ng-init="i = $index"`; usage: `(mifosInit)="row.x = …"`.
 */
@Directive({ selector: '[mifosInit]', standalone: true })
export class InitDirective implements OnInit {
  readonly mifosInit = output<void>();

  ngOnInit(): void {
    this.mifosInit.emit();
  }
}

/**
 * Everything the ported accounting templates use: the shared product set (incl. empty-href no-op, ng-show/ng-hide,
 * Chosen, AngularJS select values) plus the shared `uib-collapse` port, the plain-select unknown option, the `ng-init`
 * assignment and the chart-of-accounts tree.
 */
export const ACCOUNTING_IMPORTS = [...PRODUCT_IMPORTS, CollapseDirective, SelectUnknownDirective, InitDirective, AccTreeviewComponent];
