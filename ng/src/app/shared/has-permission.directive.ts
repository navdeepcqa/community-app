import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';
import { PermissionService } from '../core/permission.service';

/**
 * BR-3: `[mifosHasPermission]="'CREATE_OFFICE'"` shows or hides the element exactly like the legacy `has-permission`
 * attribute (the legacy jQuery show/hide, i.e. `display: none`; `!` negates) and re-evaluates on the legacy `permissionsChanged` event.
 */
@Directive({ selector: '[mifosHasPermission]', standalone: true })
export class HasPermissionDirective implements OnInit, OnDestroy {
  readonly mifosHasPermission = input.required<string>();
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly permissions = inject(PermissionService);
  private readonly bridge = inject(LegacyBridgeService);
  private off: () => void = () => undefined;
  private originalDisplay = '';

  ngOnInit(): void {
    this.originalDisplay = this.el.nativeElement.style.display === 'none' ? '' : this.el.nativeElement.style.display;
    this.apply();
    this.off = this.bridge.on('permissionsChanged', () => this.apply());
  }

  ngOnDestroy(): void {
    this.off();
  }

  private apply(): void {
    this.el.nativeElement.style.display = this.permissions.isVisible(this.mifosHasPermission())
      ? this.originalDisplay
      : 'none';
  }
}
