import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { NgTrimDirective } from '../../../shared/ng-trim.directive';
import { LegacyBridgeService } from '../../../core/legacy-bridge.service';
import { ApiValidateComponent } from '../../../shared/api-validate.component';
import { DatePopDirective } from '../../../shared/date-pop.directive';
import { FormValidateComponent } from '../../../shared/form-validate.component';
import { HasPermissionDirective } from '../../../shared/has-permission.directive';
import { OfficeOption, OrgLookupsApi } from '../org-lookups.api';
import { cleanBody, useLegacyFormat } from '../org-shared';
import { Holiday, HolidaysApi, ReschedulingRule } from './holidays.api';
import { LEGACY_SELECT } from '../../../shared/legacy-select';

/** Specific rescheduling rule ("reschedule to a specified date"), `scope.specificRescheduleType`. */
export const SPECIFIC_RESCHEDULE = 2;

export interface OfficeNode extends OfficeOption {
  parentId?: number;
  children: OfficeNode[];
  collapsed: boolean;
  selectedCheckBox?: boolean;
}

/** AddHolController's tree: offices sorted by parentId, children attached, every node starts collapsed. */
export function buildHolidayTree(offices: (OfficeOption & { parentId?: number })[]): OfficeNode[] {
  const nodes = offices.map((o) => ({ ...o, children: [] as OfficeNode[], collapsed: true }) as OfficeNode);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const sorted = [...nodes].sort((a, b) => (a.parentId ?? NaN) - (b.parentId ?? NaN));
  const roots: OfficeNode[] = [];
  for (const n of sorted) {
    if (n.parentId === undefined) {
      roots.push(n);
    } else {
      byId.get(n.parentId)?.children.push(n);
    }
  }
  return roots;
}

/**
 * Routes `#/createholiday` (S2-R008) and `#/editholiday/:id` (S2-R010). Port of createholiday.html, editholiday.html,
 * AddHolController.js and EditHolidayController.js: same fields, past-date checks on create, rescheduling rule with the
 * "reschedule to" date for the specific rule, the office tree with cascading checkboxes, request bodies and
 * navigation (create → `#/holidays`, edit → `#/viewholiday/<id>`).
 */
@Component({
  selector: 'mifos-holiday-edit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [NgTrimDirective, 
    ReactiveFormsModule,
    FormsModule,
    NgTemplateOutlet,
    TranslatePipe,
    ApiValidateComponent,
    DatePopDirective,
    FormValidateComponent,
    HasPermissionDirective, ...LEGACY_SELECT],
  template: `
    <ng-template #tree let-nodes>
      <ul>
        @if (showChangeStateAll(nodes)) {
          <div>
            <a (click)="setCollapsedRoot(nodes, false)">{{ 'label.button.expand.all' | translate }}</a> /
            <a (click)="setCollapsedRoot(nodes, true)">{{ 'label.button.collapse.all' | translate }}</a>
          </div>
        }
        @for (node of nodes; track node.id) {
          <li>
            <input
              type="checkbox"
              [ngModel]="node.selectedCheckBox"
              (ngModelChange)="node.selectedCheckBox = $event; holidayApplyToOffice(node)"
              [ngModelOptions]="{ standalone: true }"
              [attr.aria-label]="node.name"
            /><i class="collapsed" [class.ng-hide]="!(node.children.length && node.collapsed)" (click)="toggle(node)"></i
            ><i class="expanded" [class.ng-hide]="!(node.children.length && !node.collapsed)" (click)="toggle(node)"></i
            ><i class="normal" [class.ng-hide]="node.children.length"></i>
            <span [class]="node === current() ? 'selected' : ''" (click)="selectLabel(node)">() {{ node.name }} </span>
            <div [class.ng-hide]="node.collapsed">
              <ng-container *ngTemplateOutlet="tree; context: { $implicit: node.children }" />
            </div>
          </li>
        }
      </ul>
    </ng-template>
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="breadcrumb-item"><a href="#/organization">{{ 'label.anchor.organization' | translate }}</a></li>
        <li class="breadcrumb-item"><a href="#/holidays">{{ 'label.anchor.manageholidays' | translate }}</a></li>
        @if (isEdit()) {
          <li class="breadcrumb-item"><a [attr.href]="'#/viewholiday/' + (holiday()?.id ?? '')">{{ holiday()?.name }}</a></li>
          <li class="active breadcrumb-item">{{ 'label.anchor.editholiday' | translate }}</li>
        } @else {
          <li class="active breadcrumb-item">{{ 'label.anchor.createholiday' | translate }}</li>
        }
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ (isEdit() ? 'label.heading.editholiday' : 'label.heading.createholiday') | translate }}</h4>
          </div>
          <br />
          <form name="addholidayform" novalidate="" [formGroup]="form" (ngSubmit)="submit()">
            <mifos-api-validate />
            <fieldset>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="name"
                  >{{ 'label.input.name' | translate }}<span class="required">*</span></label
                >
                <div class="col-sm-3">
                  <input id="name" type="text" name="name" formControlName="name" class="form-control" required />
                </div>
                <div class="col-sm-3">
                  <mifos-form-validate [control]="form.controls.name" [submitted]="attempted()" />
                </div>
              </div>
              <div [class.ng-hide]="isEdit() && statusActive()">
                <div class="row mb-3">
                  <div class="row mx-0 px-0">
                    <label class="col-form-label text-sm-end col-sm-2" for="fromDate"
                      >{{ 'label.input.fromdate' | translate }}<span class="required">*</span></label
                    >
                    <div class="col-sm-3">
                      <input
                        id="fromDate"
                        name="fromDate"
                        type="text"
                        mifosDatePop
                        formControlName="fromDate"
                        [minDate]="isEdit() ? null : today"
                        [maxDate]="maxDate"
                        class="form-control"
                      />
                    </div>
                    <div class="px-0">
                      @if (firstError()) {
                        <span class="error">{{ 'validation.msg.holiday.date.cannot.be.past.date' | translate }}</span>
                      }
                      <mifos-form-validate [control]="form.controls.fromDate" [submitted]="attempted()" />
                    </div>
                  </div>
                  <div class="row mx-0 px-0">
                    <label class="col-form-label text-sm-end col-sm-1" for="toDate"
                      >{{ 'label.input.todate' | translate }}<span class="required">*</span></label
                    >
                    <div class="col-sm-3">
                      <input id="toDate" name="toDate" type="text" mifosDatePop formControlName="toDate" class="form-control" />
                      @if (secondError()) {
                        <span class="error">{{ 'validation.msg.holiday.date.cannot.be.past.date' | translate }}</span>
                      }
                    </div>
                  </div>
                </div>
                <div [class.row]="isEdit()" [class.mb-3]="isEdit()">
                  <div class="row mx-0">
                    <label class="col-form-label text-sm-end col-sm-2" for="repaymentSchedulingRuleType"
                      >{{ 'label.heading.repaymentscheduleing.rule' | translate }}<span class="required">*</span></label
                    >
                    <div class="col-sm-3">
                      <select ng-model="reschedulingType"
                        id="repaymentSchedulingRuleType"
                        name="schedulingRule"
                        class="form-select"
                        formControlName="reschedulingType"
                        (change)="selectRescheduleType()"
                        required
                      >
                        @for (rule of rules(); track rule.id) {
                          <option [ngValue]="rule">{{ rule.value | translate }}</option>
                        }
                      </select>
                    </div>
                    <mifos-form-validate [control]="form.controls.reschedulingType" [submitted]="attempted()" class="col-auto px-0" />
                  </div>
                </div>
                <div class="row mb-3" [class.ng-hide]="form.controls.reschedulingType.value?.id !== specific">
                  <label class="col-form-label text-sm-end col-sm-2" for="repaymentsRescheduledTo"
                    >{{ 'label.input.repaymentsheduleto' | translate }}<span class="required">*</span></label
                  >
                  <div class="col-sm-3">
                    <input
                      id="repaymentsRescheduledTo"
                      name="repaymentsRescheduledTo"
                      type="text"
                      mifosDatePop
                      formControlName="third"
                      class="form-control"
                    />
                  </div>
                  @if (!isEdit()) {
                    <div class="col-sm-3">
                      @if (thirdError()) {
                        <span class="error">{{ 'validation.msg.holiday.date.cannot.be.past.date' | translate }}</span>
                      }
                    </div>
                  }
                </div>
              </div>
              <div class="row mb-3">
                <label class="col-form-label text-sm-end col-sm-2" for="description">{{ 'label.input.description' | translate }}</label>
                <div class="col-sm-3">
                  <input ng-model="formData.description" id="description" type="text" formControlName="description" class="form-control" />
                </div>
              </div>
              @if (!isEdit()) {
                <div class="row mb-3">
                  <label class="col-form-label text-sm-end col-sm-2"
                    >{{ 'label.input.applicableoffices' | translate }}<span class="required">*</span></label
                  >
                  <div class="px-0">
                    <ng-container *ngTemplateOutlet="tree; context: { $implicit: treeData() }" />
                  </div>
                </div>
              }
              <div class="offset-md-3">
                <a
                  id="cancel"
                  class="btn btn-outline-secondary"
                  [attr.href]="isEdit() ? '#/viewholiday/' + (holiday()?.id ?? '') : '#/holidays'"
                  >{{ 'label.button.cancel' | translate }}</a
                >
                <button
                  id="save"
                  type="submit"
                  class="btn btn-primary"
                  [mifosHasPermission]="isEdit() ? 'UPDATE_HOLIDAY' : 'CREATE_HOLIDAY'"
                >
                  {{ 'label.button.save' | translate }}
                </button>
              </div>
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class HolidayEditComponent implements OnInit {
  readonly holidayId = input<string | number | null>(null);

  private readonly api = inject(HolidaysApi);
  private readonly lookups = inject(OrgLookupsApi);
  private readonly bridge = inject(LegacyBridgeService);
  private readonly fmt = useLegacyFormat();

  readonly specific = SPECIFIC_RESCHEDULE;
  readonly today = new Date();
  readonly maxDate = new Date('2050-06-22');
  readonly rules = signal<ReschedulingRule[]>([]);
  readonly holiday = signal<Holiday | null>(null);
  readonly treeData = signal<OfficeNode[]>([]);
  readonly current = signal<OfficeNode | null>(null);
  readonly attempted = signal(false);
  readonly firstError = signal(false);
  readonly secondError = signal(false);
  readonly thirdError = signal(false);
  readonly statusActive = signal(false);
  private selectedOffices: number[] = [];

  readonly isEdit = computed(() => this.holidayId() !== null && this.holidayId() !== undefined && this.holidayId() !== '');

  readonly form = new FormGroup({
    name: new FormControl<string | null>(null, Validators.required),
    fromDate: new FormControl<Date | string | null>(null),
    toDate: new FormControl<Date | string | null>(null),
    reschedulingType: new FormControl<ReschedulingRule | null>(null, Validators.required),
    third: new FormControl<Date | string | null>(null),
    description: new FormControl<string | null>(null),
  });

  ngOnInit(): void {
    if (this.isEdit()) {
      this.api.get(this.holidayId()!).subscribe((data) => {
        this.holiday.set(data);
        this.statusActive.set(data.status?.value === 'Active');
        this.form.patchValue({
          name: data.name ?? null,
          description: data.description ?? null,
          fromDate: this.fmt.editDate(data.fromDate),
          toDate: this.fmt.editDate(data.toDate),
          third: data.reschedulingType === SPECIFIC_RESCHEDULE ? this.fmt.editDate(data.repaymentsRescheduledTo) : null,
        });
        this.api.template().subscribe((rules) => {
          this.rules.set(rules);
          const match = rules.find((r) => r.id === data.reschedulingType) ?? null;
          this.form.controls.reschedulingType.setValue(match);
        });
      });
    } else {
      this.form.controls.fromDate.setValidators(Validators.required);
      this.form.controls.toDate.setValidators(Validators.required);
      this.form.patchValue({ fromDate: new Date(), toDate: new Date(), third: new Date() });
      this.lookups.offices().subscribe((offices) => {
        this.treeData.set(buildHolidayTree(offices as (OfficeOption & { parentId?: number })[]));
        this.api.template().subscribe((rules) => {
          this.rules.set(rules);
          const specific = rules.find((r) => r.id === SPECIFIC_RESCHEDULE);
          if (specific) {
            this.form.controls.reschedulingType.setValue(specific);
            this.form.controls.third.setValue(new Date());
          }
        });
      });
    }
  }

  selectRescheduleType(): void {
    const rule = this.form.controls.reschedulingType.value;
    this.form.controls.third.setValue(rule && rule.id === SPECIFIC_RESCHEDULE ? new Date() : null);
  }

  // --- office tree (TreeviewDirective "holidaytreeview") ---
  showChangeStateAll(nodes: OfficeNode[]): boolean {
    return !!nodes && nodes.some((n) => n.children.length > 0 && n.parentId === undefined);
  }

  setCollapsedRoot(nodes: OfficeNode[], state: boolean): void {
    const all = (n: OfficeNode): void => {
      n.collapsed = state;
      n.children.filter((c) => c.children.length > 0).forEach(all);
    };
    nodes.filter((n) => n.children.length > 0).forEach(all);
  }

  toggle(node: OfficeNode): void {
    node.collapsed = !node.collapsed;
  }

  selectLabel(node: OfficeNode): void {
    node.collapsed = !node.collapsed;
    this.current.set(node);
  }

  holidayApplyToOffice(node: OfficeNode): void {
    if (node.selectedCheckBox) {
      const apply = (n: OfficeNode): void => {
        n.selectedCheckBox = true;
        this.selectedOffices.push(n.id);
        n.children.forEach((c) => {
          c.selectedCheckBox = true;
          this.selectedOffices.push(c.id);
          if (c.children.length > 0) {
            apply(c);
          }
        });
      };
      apply(node);
      this.selectedOffices = [...new Set(this.selectedOffices)];
    } else {
      node.selectedCheckBox = false;
      const remove = (n: OfficeNode): void => {
        this.selectedOffices = this.selectedOffices.filter((id) => id !== n.id);
        n.children.forEach((c) => {
          c.selectedCheckBox = false;
          this.selectedOffices = this.selectedOffices.filter((id) => id !== c.id);
          if (c.children.length > 0) {
            remove(c);
          }
        });
      };
      remove(node);
    }
  }

  submit(): void {
    this.attempted.set(true);
    if (this.form.invalid) {
      return;
    }
    const v = this.form.getRawValue();
    const rule = v.reschedulingType;
    if (this.isEdit()) {
      const body: Record<string, unknown> = {
        name: v.name,
        description: v.description,
        reschedulingType: rule?.id,
        locale: this.fmt.locale(),
        dateFormat: this.fmt.df(),
      };
      if (!this.statusActive()) {
        body['fromDate'] = this.fmt.date(v.fromDate);
        body['toDate'] = this.fmt.date(v.toDate);
      }
      if (rule?.id === SPECIFIC_RESCHEDULE) {
        body['repaymentsRescheduledTo'] = this.fmt.date(v.third);
      }
      this.api.update(this.holidayId()!, cleanBody(body)).subscribe({
        next: () => this.bridge.navigate('/viewholiday/' + this.holidayId()),
        error: () => undefined,
      });
      return;
    }
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const before = (d: Date | string | null): boolean => d instanceof Date && d < yesterday;
    const first = before(v.fromDate);
    const second = before(v.toDate);
    const third = before(v.third);
    if (first || second || (rule?.id === SPECIFIC_RESCHEDULE && third)) {
      this.firstError.set(first);
      this.secondError.set(second);
      this.thirdError.set(third);
      return;
    }
    this.firstError.set(false);
    this.secondError.set(false);
    this.thirdError.set(false);
    const body: Record<string, unknown> = {
      locale: this.fmt.locale(),
      dateFormat: this.fmt.df(),
      name: v.name,
      fromDate: this.fmt.date(v.fromDate),
      toDate: this.fmt.date(v.toDate),
      reschedulingType: rule?.id,
    };
    if (rule?.id === SPECIFIC_RESCHEDULE) {
      body['repaymentsRescheduledTo'] = this.fmt.date(v.third);
    }
    body['description'] = v.description;
    body['offices'] = this.selectedOffices.map((officeId) => ({ officeId }));
    this.api.create(cleanBody(body)).subscribe({
      next: () => this.bridge.navigate('/holidays'),
      error: () => undefined,
    });
  }
}
