import { Component, ElementRef, OnDestroy, OnInit, effect, inject, input } from '@angular/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';

/**
 * Renders an nvd3 chart through the legacy `angularjs-nvd3-directives` (`<nvd3-pie-chart>`, `<nvd3-multi-bar-chart>`),
 * which still drive the global d3/nv libraries during the hybrid. The Angular component owns the data; the legacy
 * directive is compiled into an isolated AngularJS scope inside this element, so the SVG is exactly the baseline's.
 * Charts move to a maintained Angular chart library when AngularJS is removed (S10).
 */
@Component({ selector: 'mifos-legacy-chart', standalone: true, template: '' })
export class LegacyChartComponent implements OnInit, OnDestroy {
  /** The directive markup with attributes, e.g. `<nvd3-pie-chart data="data" …><svg height="300"></svg></nvd3-pie-chart>`. */
  readonly markup = input.required<string>();
  /** Values exposed on the chart scope (data, x/y/color functions). */
  readonly scopeValues = input<Record<string, unknown>>({});

  private readonly bridge = inject(LegacyBridgeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private scope: any = null;

  constructor() {
    effect(() => {
      const values = this.scopeValues();
      if (this.scope) {
        this.bridge.withRootScope(() => Object.assign(this.scope, values));
      }
    });
  }

  ngOnInit(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rootScope = this.bridge.get<any>('$rootScope');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const compile = this.bridge.get<any>('$compile');
    if (!rootScope || !compile) {
      return;
    }
    this.scope = rootScope.$new(true);
    Object.assign(this.scope, this.scopeValues());
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ng = (window as any).angular;
    const element = compile(ng.element(this.markup()))(this.scope);
    ng.element(this.host.nativeElement).append(element);
    this.bridge.withRootScope(() => undefined);
  }

  ngOnDestroy(): void {
    this.scope?.$destroy();
  }
}
