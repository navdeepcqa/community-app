import { Directive, ElementRef, HostListener, effect, inject, signal } from '@angular/core';

/**
 * `uib-dropdown` (ui-bootstrap 1.3.2) as used by the loan "More" menus: the element gets the `show` class (and so does its `.dropdown-menu`; Bootstrap 3 used `open`) when its
 * `[mifosDropdownToggle]` is clicked, and loses it on the next click anywhere (including a menu item) or on Escape.
 */
@Directive({ selector: '[mifosDropdown]', standalone: true, host: { '[class.show]': 'isOpen()' } })
export class DropdownDirective {
  readonly isOpen = signal(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Bootstrap 5 shows the menu with `.dropdown-menu.show`.
    effect(() => {
      const open = this.isOpen();
      this.el.nativeElement.querySelector(':scope > .dropdown-menu')?.classList.toggle('show', open);
    });
  }

  toggle(): void {
    this.isOpen.update((v) => !v);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) {
      return;
    }
    const toggle = this.el.nativeElement.querySelector('[mifosDropdownToggle]');
    if (toggle && toggle.contains(event.target as Node)) {
      return;
    }
    this.isOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }
}

@Directive({
  selector: '[mifosDropdownToggle]',
  standalone: true,
  host: { 'aria-haspopup': 'true', '[attr.aria-expanded]': 'dropdown.isOpen()', class: 'dropdown-toggle' },
})
export class DropdownToggleDirective {
  readonly dropdown = inject(DropdownDirective);

  @HostListener('click', ['$event'])
  onClick(event: Event): void {
    event.preventDefault();
    this.dropdown.toggle();
  }
}
