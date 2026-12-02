import { Directive, ElementRef, OnChanges, inject, input } from '@angular/core';

/**
 * An element with both `ng-show="a"` and `ng-hide="b"`: each directive adds/removes the `ng-hide` class only when its
 * own value changes, and AngularJS's $animate queue cancels an add and a remove of the same class made in one digest.
 * So the class follows whichever value changed last, and is left as it was when both change together (e.g. at
 * start-up). Port shared by the legacy-port slices (S9 found it; S4 base).
 */
@Directive({ selector: '[mifosShowHide]', standalone: true })
export class ShowHideDirective implements OnChanges {
  /** [ng-show value, ng-hide value] */
  readonly mifosShowHide = input.required<[boolean, boolean]>();
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private last: [boolean, boolean] | null = null;

  // ngOnChanges runs once per new [show, hide] pair, after the binding updated (ngDoCheck would see the previous one).
  ngOnChanges(): void {
    this.apply(this.mifosShowHide());
  }

  private apply([show, hide]: [boolean, boolean]): void {
    const prev = this.last;
    this.last = [show, hide];
    const wantShow = !prev || prev[0] !== show ? (show ? 'remove' : 'add') : null;
    const wantHide = !prev || prev[1] !== hide ? (hide ? 'add' : 'remove') : null;
    const ops = [wantShow, wantHide].filter((x) => x !== null);
    if (ops.length === 2 && ops[0] !== ops[1]) {
      return; // an add and a remove in the same digest cancel out
    }
    if (ops.length) {
      this.el.nativeElement.classList.toggle('ng-hide', ops[0] === 'add');
    }
  }
}
