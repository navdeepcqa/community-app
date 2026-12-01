import { AfterViewInit, Directive, ElementRef, OnDestroy, effect, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Port of the legacy `chosen="list"` attribute (ChosenComboboxDirective.js): applies the jQuery Chosen plugin with
 * `{search_contains: true}` and refreshes it when the option list or the value changes, so the select renders the
 * same searchable combobox (`#<id>_chosen`) as the baseline. During the hybrid jQuery and Chosen are already loaded
 * by the legacy app; without them the native select is used unchanged.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JQueryLike = any;

@Directive({ selector: 'select[mifosChosen]', standalone: true })
export class ChosenDirective implements AfterViewInit, OnDestroy {
  /** The option list; changes trigger `chosen:updated`. */
  readonly mifosChosen = input<unknown>();
  private readonly el = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly control = inject(NgControl, { optional: true, self: true });
  private $el: JQueryLike = null;
  private sub: { unsubscribe(): void } | null = null;
  private observer: MutationObserver | null = null;

  constructor() {
    effect(() => {
      this.mifosChosen();
      this.refresh();
    });
  }

  ngAfterViewInit(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const jq: JQueryLike = (window as any).jQuery;
    if (!jq || !jq.fn || !jq.fn.chosen) {
      return;
    }
    this.$el = jq(this.el.nativeElement);
    this.$el.chosen({ search_contains: true });
    // Chosen fires a jQuery 'change' on the select (`trigger('change')`, which does not reach native listeners); forward
    // it to Angular forms as a native event. Only jQuery-triggered events are forwarded: jQuery handlers also receive
    // native 'change' events, so forwarding those too would re-dispatch forever (shared fix from S3/S5/S8).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.$el.on('change', (e: any) => {
      if (e?.isTrigger) {
        this.el.nativeElement.dispatchEvent(new Event('change'));
      }
    });
    this.sub = this.control?.valueChanges?.subscribe(() => this.refresh()) ?? null;
    // Option labels can change after start-up (translations load asynchronously, @for options render later); the legacy
    // directive re-rendered on every digest, so refresh Chosen whenever the options' text or list changes (S4/S8).
    this.observer = new MutationObserver(() => this.refresh());
    this.observer.observe(this.el.nativeElement, { childList: true, subtree: true, characterData: true });
    this.refresh();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.observer?.disconnect();
    if (this.$el) {
      this.$el.off('change');
      this.$el.chosen('destroy');
    }
  }

  private refresh(): void {
    if (this.$el) {
      // Let Angular render the options/selection first.
      setTimeout(() => {
        selectNullOption(this.el.nativeElement, this.control?.value);
        this.$el.trigger('liszt:updated');
        this.$el.trigger('chosen:updated');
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
