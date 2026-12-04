import { AfterViewInit, Directive, ElementRef, OnDestroy, effect, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { ChosenSelect } from './chosen-select';

/**
 * Port of the legacy `chosen="list"` attribute (ChosenComboboxDirective.js): turns the select into the Chosen
 * searchable combobox (`#<id>_chosen`, `{search_contains: true}`) and refreshes it when the option list or the value
 * changes. Since S11 B2 the combobox is `ChosenSelect` (shared/chosen-select.ts, a jQuery-free port of Chosen 1.0.0
 * with the same markup); the native select stays in the DOM (hidden) with its options, values and attributes, and a
 * selection made in the combobox is dispatched to Angular forms as a native `change` event on it.
 */
@Directive({ selector: 'select[mifosChosen]', standalone: true })
export class ChosenDirective implements AfterViewInit, OnDestroy {
  /** The option list; changes refresh the combobox (`chosen:updated`). */
  readonly mifosChosen = input<unknown>();
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly control = inject(NgControl, { optional: true, self: true });
  private chosen: ChosenSelect | null = null;
  private sub: { unsubscribe(): void } | null = null;
  private observer: MutationObserver | null = null;
  private onNativeChange = () => this.refresh();

  constructor() {
    effect(() => {
      this.mifosChosen();
      this.refresh();
    });
  }

  ngAfterViewInit(): void {
    const select = this.el.nativeElement;
    this.chosen = new ChosenSelect(select, { search_contains: true });
    // A value set on the select directly (tests, other scripts) is shown too.
    select.addEventListener('change', this.onNativeChange);
    this.sub = this.control?.valueChanges?.subscribe(() => this.refresh()) ?? null;
    // Option labels can change after start-up (translations load asynchronously, @for options render later); the legacy
    // directive re-rendered on every digest, so refresh whenever the options' text or list changes (S4/S8).
    this.observer = new MutationObserver(() => this.refresh());
    this.observer.observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
    this.refresh();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.observer?.disconnect();
    this.el.nativeElement.removeEventListener('change', this.onNativeChange);
    this.chosen?.destroy();
    this.chosen = null;
  }

  private refresh(): void {
    if (this.chosen) {
      // Let Angular render the options/selection first.
      setTimeout(() => {
        if (!this.chosen) return;
        selectNullOption(this.el.nativeElement, this.control?.value);
        this.chosen.update();
      });
    }
  }
}

/**
 * AngularJS selects the empty option (`value=""`/null) when the model is null or undefined; Angular's select accessor
 * builds "0: undefined" for an undefined model and leaves nothing selected (`selectedIndex -1`). Select the null
 * option in that case so the select (and Chosen) shows the same text as the legacy app (shared fix from S5).
 */
export function selectNullOption(select: HTMLSelectElement, value: unknown): void {
  if (select.multiple || select.selectedIndex !== -1 || (value !== null && value !== undefined)) {
    return;
  }
  const index = Array.from(select.options).findIndex((o) => /^\d+: null$/.test(o.value) || o.value === '');
  if (index >= 0) {
    select.selectedIndex = index;
  }
}
