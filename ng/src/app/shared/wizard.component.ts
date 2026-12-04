import { ChangeDetectionStrategy, Component, ContentChild, ElementRef, OnDestroy, booleanAttribute, inject, input, output } from '@angular/core';
import { NgForm } from '@angular/forms';

/**
 * Port of angular-wizard 0.4 (app/scripts/modules/angular-wizard.js) as used by the legacy product screens:
 * `<wizard current-step=… on-finish=…>` with `<wz-step wz-title=…>` children, the same `wizard.html` / `step.html`
 * markup (progress indicator classes, `.step.current/.done`, hidden steps) and the same navigation rules, including
 * the legacy quirks: an invalid step still advances (marked "danger"), clicking a header validates the current step's
 * form without moving, and `checkValid` on the last step calls finish.
 *
 * Usage: `<div mifosWizard #wiz="mifosWizard" class="card well" (finish)="submit()">` with
 * `<div mifosWzStep wzTitle="…">` children (each with its own `<form #F="ngForm">`).
 */
@Component({
  selector: 'div[mifosWizard]',
  standalone: true,
  // Eager like the route host and the ported screens: next()/checkValid() are called from the steps' projected content
  // (declared in the screen's view), so an OnPush wizard would keep showing the old progress indicator.
  changeDetection: ChangeDetectionStrategy.Eager,
  exportAs: 'mifosWizard',
  host: { class: 'wiz-container' },
  template: `<div class="row "><div class="col-md-12 "><h3 [class.ng-hide]="enabledSteps().length > 1">{{
          enabledSteps()[0]?.wzTitle()
        }}</h3>
        <ul class="progress-indicator" [class.ng-hide]="!(enabledSteps().length > 1)">
          @for (step of enabledSteps(); track $index) {
            <li
              (click)="goTo(step, true)"
              [class.progress-current]="step.selected"
              [class.progress-todo]="!step.completed && !step.selected"
              [class.progress-done]="step.completed && !step.selected"
              [class.progress-danger]="step.danger && !step.selected"
            ><span class="bubble"></span><i class="fa fa-check" [class.ng-hide]="!(step.completed && !step.selected)"></i
              ><i class="fa fa-repeat" [class.ng-hide]="!step.selected"></i
              ><i class="fa fa-times" [class.ng-hide]="!(step.danger && !step.selected)"></i>{{ step.wzTitle() }}</li>
          }
        </ul>
      </div>
    </div>
    <div class="row ">
      <div class="steps col-md-12"><ng-content /></div>
    </div>`,
})
export class WizardComponent {
  readonly finish = output<void>();

  private readonly host = inject(ElementRef, { optional: true });
  private readonly steps: WzStepComponent[] = [];
  private selectedStep: WzStepComponent | null = null;
  private firstRun = true;

  enabledSteps(): WzStepComponent[] {
    return this.steps.filter((s) => s && !s.wzDisabled());
  }

  addStep(step: WzStepComponent): void {
    this.steps.push(step);
    if (this.enabledSteps()[0] === step) {
      this.goTo(step);
    }
  }

  removeStep(step: WzStepComponent): void {
    const index = this.steps.indexOf(step);
    if (index > 0) {
      this.steps.splice(index, 1);
    }
  }

  /** angular-wizard `removeSteps(index, length)` (`steps.splice` on the wizard scope), used before re-adding data-table steps (S7). */
  removeSteps(index: number, length: number): void {
    this.steps.splice(index, length);
  }

  currentStepNumber(): number {
    return this.stepIdx(this.selectedStep) + 1;
  }

  currentStep(): WzStepComponent | null {
    return this.selectedStep;
  }

  /** angular-wizard `goTo(step, onClick)`. */
  goTo(step: WzStepComponent | undefined, onClick = false): void {
    if (!step) {
      return;
    }
    if (this.firstRun) {
      this.unselectAll();
      this.selectedStep = step;
      step.selected = true;
      this.firstRun = false;
      return;
    }
    const current = this.enabledSteps()[Math.max(this.currentStepNumber() - 1, 0)];
    const form = current && !current.wzIgnoreForm() ? current.form : null;
    if (onClick && form) {
      this.checkValid(form, onClick);
    }
    this.unselectAll();
    this.selectedStep = step;
    step.selected = true;
    this.revealProgress();
  }

  /**
   * After a step change, bring the progress indicator back into view when it has scrolled above the viewport, so the
   * new step's header is visible (Bootstrap 5 form rows are slightly taller than Bootstrap 3, so a long step can leave
   * the header just off-screen where the original app still showed it). No scroll when it is already visible.
   */
  private revealProgress(): void {
    const el = this.host?.nativeElement as HTMLElement | undefined;
    if (!el) {
      return;
    }
    setTimeout(() => {
      if (typeof el.getBoundingClientRect === 'function' && el.getBoundingClientRect().top < 0) {
        el.scrollIntoView?.({ block: 'start' });
      }
    }, 0);
  }

  /** `WizardHandler.wizard().checkValid(form, onClick)`. */
  checkValid(form: { valid: boolean | null }, onClick = false): void {
    if (form.valid) {
      if (this.selectedStep) {
        this.selectedStep.danger = false;
      }
      this.next(undefined, onClick);
    } else {
      this.next(() => {
        if (this.selectedStep) {
          this.selectedStep.danger = true;
        }
        return true;
      }, onClick);
    }
  }

  /** `WizardHandler.wizard().next(callback, onClick)`, including the legacy double call of finish/goTo. */
  next(callback?: () => boolean, onClick = false): void {
    const enabled = this.enabledSteps();
    const index = this.stepIdx(this.selectedStep);
    if (callback) {
      if (callback()) {
        if (index === enabled.length - 1) {
          this.finishWizard();
        } else if (!onClick) {
          this.goTo(enabled[index + 1]);
        }
      } else {
        return;
      }
    }
    if (this.selectedStep) {
      this.selectedStep.completed = !callback;
    }
    if (index === enabled.length - 1) {
      this.finishWizard();
    } else if (!onClick) {
      this.goTo(enabled[index + 1]);
    }
  }

  /** `wz-previous`. */
  previous(): void {
    const index = this.stepIdx(this.selectedStep);
    if (index === 0) {
      throw new Error("Can't go back. It's already in step 0");
    }
    this.goTo(this.enabledSteps()[index - 1]);
  }

  /** `WizardHandler.wizard().goTo(n | title)`. */
  goToStep(step: number | string): void {
    setTimeout(() => {
      const enabled = this.enabledSteps();
      this.goTo(typeof step === 'number' ? enabled[step] : enabled.find((s) => s.wzTitle() === step));
    });
  }

  finishWizard(): void {
    this.finish.emit();
  }

  private stepIdx(step: WzStepComponent | null): number {
    return step ? this.enabledSteps().indexOf(step) : -1;
  }

  private unselectAll(): void {
    for (const s of this.enabledSteps()) {
      s.selected = false;
    }
    this.selectedStep = null;
  }
}

/** One `<wz-step>`: `step.html` markup (`.step`, `current`/`done`, hidden unless selected). */
@Component({
  selector: 'div[mifosWzStep]',
  standalone: true,
  host: {
    class: 'step',
    '[class.current]': 'selected',
    '[class.done]': 'completed',
    '[class.ng-hide]': '!selected',
  },
  template: '<ng-content />',
})
export class WzStepComponent implements OnDestroy {
  readonly wzTitle = input('');
  readonly wzDisabled = input(false, { transform: booleanAttribute });
  /** The step's first form has no `ng-submit` (legacy then never wires it, so a header click does not validate it). */
  readonly wzIgnoreForm = input(false, { transform: booleanAttribute });
  /** The step's form; legacy only wires it when the form has `ng-submit`, which every product step form has. */
  @ContentChild(NgForm) form: NgForm | null = null;

  selected = false;
  completed = false;
  danger = false;

  private readonly wizard = inject(WizardComponent);

  constructor() {
    this.wizard.addStep(this);
  }

  ngOnDestroy(): void {
    this.wizard.removeStep(this);
  }
}
