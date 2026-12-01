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
    // Chosen fires a jQuery 'change' on the select; forward it to Angular forms.
    this.$el.on('change', () => this.el.nativeElement.dispatchEvent(new Event('change')));
    this.sub = this.control?.valueChanges?.subscribe(() => this.refresh()) ?? null;
    this.refresh();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.$el) {
      this.$el.off('change');
      this.$el.chosen('destroy');
    }
  }

  private refresh(): void {
    if (this.$el) {
      // Let Angular render the options/selection first.
      setTimeout(() => {
        this.$el.trigger('liszt:updated');
        this.$el.trigger('chosen:updated');
      });
    }
  }
}
