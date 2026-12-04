import { Directive, ElementRef, HostListener, inject } from '@angular/core';

/**
 * Port of UI Bootstrap 1.3.2 `uib-dropdown` / `uib-dropdown-toggle` as used by the ported account views ("More"
 * action menus): clicking the toggle opens/closes the menu by toggling the `show` class on the `uib-dropdown`
 * element (Bootstrap 5: `show` on the element and its `.dropdown-menu`; BS3 used `open`); with the default `auto-close="always"` any other click (including a menu item) or Escape closes it.
 * The toggle gets `aria-haspopup="true"` and `aria-expanded`, as UIB sets them.
 */
@Directive({ selector: '[uib-dropdown]', standalone: true })
export class DropdownDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  private toggleEl(): HTMLElement | null {
    return this.el.nativeElement.querySelector<HTMLElement>('[uib-dropdown-toggle]');
  }

  get isOpen(): boolean {
    return this.el.nativeElement.classList.contains('show');
  }

  set(open: boolean): void {
    this.el.nativeElement.classList.toggle('show', open);
    this.el.nativeElement.querySelector(':scope > .dropdown-menu')?.classList.toggle('show', open);
    this.toggleEl()?.setAttribute('aria-expanded', String(open));
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    const toggle = this.toggleEl();
    if (toggle && e.target instanceof Node && toggle.contains(e.target)) {
      e.preventDefault();
      this.set(!this.isOpen);
      return;
    }
    if (this.isOpen) {
      this.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen) {
      this.set(false);
    }
  }
}

/** `uib-dropdown-toggle`: the accessibility attributes UIB adds to the toggle. */
@Directive({
  selector: '[uib-dropdown-toggle]',
  standalone: true,
  host: { 'aria-haspopup': 'true', 'aria-expanded': 'false' },
})
export class DropdownToggleDirective {}
