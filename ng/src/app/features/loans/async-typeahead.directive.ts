import { ComponentRef, Directive, ElementRef, HostListener, OnDestroy, ViewContainerRef, inject, input, output } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { TypeaheadPopupComponent } from '../../shared/ui-bootstrap';

/**
 * `uib-typeahead="item as label for item in source($viewValue)"` with a server-side source (the legacy loan screens look
 * clients up by name as the user types). Suggestions are the source's results in server order (no client-side filter,
 * like the legacy expression), arrow keys / Enter / Tab / click select, Esc closes, `typeahead-editable="false"` (the
 * model is only set by a selection, emitted as `selectItem`). Popup markup = ui-bootstrap's.
 */
let nextId = 0;

@Directive({
  selector: 'input[mifosAsyncTypeahead]',
  standalone: true,
  // ui-bootstrap sets these on the input (axe reports aria-expanded on a text input there too: kept for parity)
  host: { 'aria-autocomplete': 'list', '[attr.aria-expanded]': 'popup ? "true" : "false"', '[attr.aria-owns]': 'popupId' },
})
export class AsyncTypeaheadDirective<T = unknown> implements OnDestroy {
  readonly source = input.required<(query: string) => Observable<T[]>>({ alias: 'mifosAsyncTypeahead' });
  readonly itemLabel = input<(item: T) => string>((item: T) => String(item));
  readonly selectItem = output<T>();

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly vcr = inject(ViewContainerRef);
  protected popup: ComponentRef<TypeaheadPopupComponent> | null = null;
  protected readonly popupId = `typeahead-${++nextId}-${Math.floor(Math.random() * 10000)}`;
  private current: T[] = [];
  private pending: Subscription | null = null;

  @HostListener('input')
  onInput(): void {
    const query = this.el.nativeElement.value;
    this.pending?.unsubscribe();
    if (!query) {
      this.close();
      return;
    }
    this.pending = this.source()(query).subscribe((items) => {
      if (this.el.nativeElement.value !== query) {
        return;
      }
      this.current = items ?? [];
      if (!this.current.length) {
        this.close();
        return;
      }
      if (!this.popup) {
        this.popup = this.vcr.createComponent(TypeaheadPopupComponent);
        this.popup.instance.pick.subscribe((i: number) => this.choose(i));
      }
      const el = this.el.nativeElement;
      this.popup.instance.top.set(el.offsetTop + el.offsetHeight);
      this.popup.instance.left.set(el.offsetLeft);
      this.popup.instance.query.set(query);
      this.popup.instance.activeIndex.set(0);
      this.popup.instance.matches.set(this.current.map((i) => this.itemLabel()(i)));
      this.popup.changeDetectorRef.detectChanges();
    });
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.popup || !this.current.length) {
      return;
    }
    const inst = this.popup.instance;
    if (event.key === 'ArrowDown') {
      inst.activeIndex.set((inst.activeIndex() + 1) % this.current.length);
    } else if (event.key === 'ArrowUp') {
      inst.activeIndex.set((inst.activeIndex() - 1 + this.current.length) % this.current.length);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      this.choose(inst.activeIndex());
      return;
    } else if (event.key === 'Escape') {
      this.close();
      return;
    } else {
      return;
    }
    event.preventDefault();
    this.popup.changeDetectorRef.detectChanges();
  }

  @HostListener('blur')
  onBlur(): void {
    setTimeout(() => this.close(), 150);
  }

  ngOnDestroy(): void {
    this.pending?.unsubscribe();
    this.close();
  }

  private choose(index: number): void {
    const item = this.current[index];
    if (item === undefined) {
      return;
    }
    this.el.nativeElement.value = this.itemLabel()(item);
    this.close();
    this.selectItem.emit(item);
  }

  private close(): void {
    this.popup?.destroy();
    this.popup = null;
    this.current = [];
  }
}
