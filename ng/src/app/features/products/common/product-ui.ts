import { CommonModule, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injectable, Injector, TemplateRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { ChosenDirective } from '../../../shared/chosen.directive';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { EmptyHrefDirective } from '../../../shared/empty-href.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { LateValidateDirective } from '../../../shared/late-validate.directive';
import { LEGACY_SELECT } from '../../../shared/legacy-select';
import { openLegacyModal } from '../../../shared/legacy-modal';
import { NgOptionsUnknownDirective } from '../../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { FORMAT_PIPES } from '../../../shared/format/format.pipes';
import { PaginationComponent } from '../../../shared/pagination.component';
import { DateFormatPipe } from '../../../shared/pipes';
import { ShowHideDirective } from '../../../shared/show-hide.directive';
import { WizardComponent, WzStepComponent } from '../../../shared/wizard.component';
import { AutofocusDirective } from '../../../shared/autofocus.directive';
import { DecimalsDirective } from '../../../shared/decimals.directive';
import { NumberFormatDirective } from '../../organization/number-format.directive';

/** Dialog body: the screen's `<ng-template let-m>` rendered with the dialog's context (focus on the dialog itself). */
@Component({
  selector: 'mifos-product-dialog',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<div tabindex="-1" ngbAutofocus><ng-container *ngTemplateOutlet="template; context: { $implicit: context }" /></div>',
})
export class ProductDialogHostComponent {
  template: TemplateRef<unknown> | null = null;
  context: unknown = {};
}

/** Opens a screen's dialog template with Bootstrap 3 styling (what `$uibModal.open({templateUrl})` showed). */
@Injectable({ providedIn: 'root' })
export class ProductDialogs {
  private readonly modals = inject(NgbModal);
  private readonly injector = inject(Injector);

  open<C>(template: TemplateRef<unknown>, context: C, options: { size?: string } = {}): NgbModalRef {
    const ref = openLegacyModal(this.modals, ProductDialogHostComponent, this.injector, { size: options.size, backdrop: true });
    const host = ref.componentInstance as ProductDialogHostComponent;
    host.template = template;
    host.context = context;
    return ref;
  }
}

/** Everything the product templates use (Bootstrap 3 markup, AngularJS option values, legacy form helpers). */
export const PRODUCT_UI_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  ...FORMAT_PIPES,
  DateFormatPipe,
  ApiValidateComponent,
  FormValidateComponent,
  HasPermissionDirective,
  ChosenDirective,
  DatePopDirective,
  NumberFormatDirective,
  LateValidateDirective,
  AutofocusDirective,
  DecimalsDirective,
  NgTrimDirective,
  WizardComponent,
  WzStepComponent,
  PaginationComponent,
  EmptyHrefDirective,
  ShowHideDirective,
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
];
