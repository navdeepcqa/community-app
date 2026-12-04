import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { CommandResult, DialogContext, InstallmentChange, LoanAccount, LoanSchedule, SchedulePeriod } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/adjustrepaymentschedule/:accountId` (S6-R008). Port of AdjustRepaymentSchdule.html + AdjustRepaymentSchedule.js. */
@Component({
  selector: 'mifos-adjust-repayment-schedule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  // the legacy view uses AngularJS `<ng-form>` row groups
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './adjust-schedule.component.html',
})
export class AdjustRepaymentScheduleComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly fmt = inject(FormatService);
  protected readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  /** Client-side messages for `<mifos-api-validate>`; undefined = show the API errors. */
  errorDetails: string[] | undefined = undefined;
  @Input() accountId?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly patternTpl = viewChild.required<TemplateRef<{ $implicit: PatternDialog }>>('tpl_pattern');
  private readonly resetTpl = viewChild.required<TemplateRef<DialogContext>>('tpl_resetschedule');
  formData: { exceptions?: ScheduleExceptions; locale?: string; dateFormat?: string } = {};
  enablePrincipal = false;
  enableInstallment = false;
  newinstallments: SchedulePeriod[] = [];
  deletedinstallments: { dueDate: string | Date | number[] | undefined }[] = [];
  modifiedinstallments: InstallmentChange[] = [];
  days: number[] = Array.from({ length: 31 }, (_, i) => i + 1);
  months: number[] = Array.from({ length: 12 }, (_, i) => i + 1);
  loandetails: DynamicJson;
  decimals: number | undefined;
  restrictDate: Date | undefined = undefined;
  visitValidation: unknown;

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.newinstallments.splice(0);
    this.deletedinstallments.splice(0);
    this.modifiedinstallments.splice(0);
    this.api.loanAccount({ loanId: this.accountId, associations: 'repaymentSchedule', exclude: 'guarantors' }).subscribe(
      (data) => {
        this.loandetails = data as AdjustScheduleLoan;
        this.decimals = data.currency!.decimalPlaces;
        const periods = this.loandetails!.repaymentSchedule.periods;
        let i = 0;
        while (i < periods.length) {
          if (periods[i].period) {
            const p = periods[i];
            p.dueDate = new Date(p.dueDate as string);
            p.originalDueDate = p.dueDate;
            p.oroginalPrincipalDue = p.principalDue;
            p.originaltotalInstallmentAmountForPeriod = p.totalInstallmentAmountForPeriod;
            p.formattedDueDate = this.fmt.dateOrValue(p.dueDate, this.fmt.dateFormat) as string;
            i++;
          } else {
            periods.splice(i, 1);
          }
        }
        if (data.interestType!.code == 'interestType.flat') {
          this.enablePrincipal = true;
          this.enableInstallment = false;
        } else if (data.interestType!.code == 'interestType.declining.balance') {
          if (data.amortizationType!.code == 'amortizationType.equal.principal') {
            this.enablePrincipal = true;
          } else if (data.amortizationType!.code == 'amortizationType.equal.installments') {
            this.enableInstallment = true;
          }
        } else {
          this.enablePrincipal = false;
          this.enableInstallment = false;
        }
      },
    );
  }

  pattern(): void {
    const ctx: PatternDialog = {
      periods: this.loandetails!.repaymentSchedule.periods,
      enablePrincipal: this.enablePrincipal,
      enableInstallment: this.enableInstallment,
      months: this.months,
      days: this.days,
      adjustmentData: {},
      invaliddaterangeerror: false,
    };
    const ref = this.modal.open(this.patternTpl(), {
      $implicit: Object.assign(ctx, {
        submit: () => {
          const ad = ctx.adjustmentData;
          const t1 = ad.fromDate!.getTime();
          let t2 = ad.fromDate!.getTime();
          if (ad.toDate) {
            t2 = ad.toDate.getTime();
            if (t1 > t2) {
              ctx.invaliddaterangeerror = true;
              return;
            }
          }
          ctx.invaliddaterangeerror = false;
          ref.close(ad);
          for (const i in this.loandetails!.repaymentSchedule.periods) {
            const p = this.loandetails!.repaymentSchedule.periods[i];
            const due = p.dueDate as Date;
            if (due.getTime() >= t1 && due.getTime() <= t2) {
              if (ctx.enableInstallment && ad.totalInstallmentAmountForPeriod) {
                p.totalInstallmentAmountForPeriod = ad.totalInstallmentAmountForPeriod;
              } else if (ctx.enablePrincipal && ad.principalDue) {
                p.principalDue = ad.principalDue;
              }
              if (ad.month || ad.day) {
                const tempDate = new Date(due);
                if (ad.month) {
                  tempDate.setMonth(parseInt(String(ad.month)) + due.getMonth());
                }
                if (ad.day) {
                  const uiday = parseInt(String(ad.day));
                  tempDate.setDate(numberOfDays(tempDate.getFullYear(), tempDate.getMonth() + 1, uiday));
                }
                p.dueDate = new Date(tempDate);
                p.formattedDueDate = this.fmt.dateOrValue(p.dueDate, this.fmt.dateFormat) as string;
              }
            }
          }
        },
        cancel: () => ref.dismiss('cancel'),
      }),
    });
  }

  addInstallment(index: number): void {
    const installment: SchedulePeriod = {};
    this.loandetails!.repaymentSchedule.periods.splice(index + 1, 0, installment);
    this.newinstallments.push(installment);
  }

  deleteInstallment(index: number): void {
    const periods = this.loandetails!.repaymentSchedule.periods;
    if (periods[index].period) {
      this.deletedinstallments.push({ dueDate: this.fmt.dateOrValue(periods[index].dueDate, this.fmt.dateFormat) as string });
    } else {
      const i = this.newinstallments.indexOf(periods[index]);
      if (i >= 0) {
        this.newinstallments.splice(i, 1);
      }
    }
    periods.splice(index, 1);
  }

  private getNewInstallments(): InstallmentChange[] {
    return this.newinstallments.map((n) => {
      const t: InstallmentChange = { dueDate: this.fmt.dateOrValue(n.dueDate, this.fmt.dateFormat) as string };
      if (this.enablePrincipal) t.principal = n.principalDue;
      if (this.enableInstallment) t.installmentAmount = n.totalInstallmentAmountForPeriod;
      return t;
    });
  }

  private constructRequestData(): ScheduleExceptions {
    const exceptions: ScheduleExceptions = {};
    const modified = this.getUpdatedInstallments();
    if (modified.length > 0) exceptions.modifiedinstallments = modified;
    const newinstalls = this.getNewInstallments();
    if (newinstalls.length > 0) exceptions.newinstallments = newinstalls;
    if (this.deletedinstallments.length > 0) exceptions.deletedinstallments = this.deletedinstallments;
    return exceptions;
  }

  private getUpdatedInstallments(): InstallmentChange[] {
    const modified: InstallmentChange[] = [];
    let modifiedIndex = 0;
    this.modifiedinstallments.splice(0);
    for (const i in this.loandetails!.repaymentSchedule.periods) {
      const p = this.loandetails!.repaymentSchedule.periods[i];
      if (!p.period) continue;
      const dateModified = p.originalDueDate!.getTime() != (p.dueDate as Date).getTime();
      if (!p.principalDue) p.principalDue = 0;
      const principalModified = p.oroginalPrincipalDue != p.principalDue;
      if (!p.totalInstallmentAmountForPeriod) p.totalInstallmentAmountForPeriod = 0;
      const installmentModified = p.originaltotalInstallmentAmountForPeriod != p.totalInstallmentAmountForPeriod;
      if (dateModified || principalModified || installmentModified) {
        const modifiedInstallment: InstallmentChange = {};
        this.modifiedinstallments.push({});
        modifiedInstallment.dueDate = this.fmt.dateOrValue(p.originalDueDate, this.fmt.dateFormat);
        this.modifiedinstallments[modifiedIndex].dueDate = p.originalDueDate;
        if (dateModified) {
          modifiedInstallment.modifiedDueDate = this.fmt.dateOrValue(p.dueDate, this.fmt.dateFormat) as string;
          this.modifiedinstallments[modifiedIndex].modifiedDueDate = p.dueDate as Date;
        }
        if (this.enablePrincipal && principalModified) {
          modifiedInstallment.principal = p.principalDue;
          this.modifiedinstallments[modifiedIndex].oroginalPrincipalDue = p.oroginalPrincipalDue;
          this.modifiedinstallments[modifiedIndex].principal = p.principalDue;
        }
        if (this.enableInstallment && installmentModified) {
          modifiedInstallment.installmentAmount = p.totalInstallmentAmountForPeriod;
          this.modifiedinstallments[modifiedIndex].originaltotalInstallmentAmountForPeriod = p.originaltotalInstallmentAmountForPeriod;
          this.modifiedinstallments[modifiedIndex].installmentAmount = p.totalInstallmentAmountForPeriod;
        }
        modified.push(modifiedInstallment);
        modifiedIndex++;
      }
    }
    return modified;
  }

  resetToOriginalSchedule(): void {
    const ref = this.modal.open(this.resetTpl(), {
      $implicit: {
        delete: () =>
          this.api.scheduleCommand('deleteVariations', { loanId: this.accountId }).subscribe(() => {
            ref.close('Close');
            this.loadData();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  private validateBeforesendingdata(): boolean {
    return this.loandetails!.repaymentSchedule.periods.some((p: SchedulePeriod) => !p.dueDate);
  }

  validate(): boolean | undefined {
    if (this.validateBeforesendingdata()) return true;
    this.formData.exceptions = this.constructRequestData();
    const ex = this.formData.exceptions;
    if (!ex.modifiedinstallments && !ex.newinstallments && !ex.deletedinstallments) {
      return undefined;
    }
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.api.scheduleCommand('calculateLoanSchedule', { loanId: this.accountId }, this.formData).subscribe((schedule) => {
      const data = schedule as LoanSchedule & { periods: SchedulePeriod[] };
      for (const i in data.periods) {
        const vp = data.periods[i];
        let index: number | string = -1;
        const date = new Date(vp.dueDate as string);
        for (const j in this.modifiedinstallments) {
          const mi = this.modifiedinstallments[j];
          if (mi.dueDate && (mi.dueDate as Date).getTime() == date.getTime()) {
            index = j;
            break;
          }
          if (mi.modifiedDueDate && (mi.modifiedDueDate as Date).getTime() == date.getTime()) {
            index = j;
            break;
          }
        }
        vp.dueDate = date;
        if ((index as number) > -1) {
          const mi = this.modifiedinstallments[index as number];
          vp.originalDueDate = (mi.modifiedDueDate ? mi.dueDate : vp.dueDate) as Date;
          vp.oroginalPrincipalDue = mi.principal ? mi.oroginalPrincipalDue : vp.principalDue;
          vp.originaltotalInstallmentAmountForPeriod = mi.installmentAmount ? mi.originaltotalInstallmentAmountForPeriod : vp.totalInstallmentAmountForPeriod;
        } else {
          vp.originalDueDate = vp.dueDate;
          vp.oroginalPrincipalDue = vp.principalDue;
          vp.originaltotalInstallmentAmountForPeriod = vp.totalInstallmentAmountForPeriod;
        }
        vp.formattedDueDate = this.fmt.dateOrValue(vp.dueDate, this.fmt.dateFormat) as string;
      }
      this.loandetails!.repaymentSchedule = data;
    });
    return undefined;
  }

  submit(): void {
    this.formData.locale = this.fmt.localeCode;
    this.formData.dateFormat = this.fmt.dateFormat;
    this.formData.exceptions = this.constructRequestData();
    this.api.scheduleCommand<CommandResult>('addVariations', { loanId: this.accountId }, this.formData).subscribe((data) => {
      this.nav.navigate('/viewloanaccount/' + data.loanId);
    });
  }
}

type AdjustScheduleLoan = LoanAccount & { repaymentSchedule: LoanSchedule & { periods: SchedulePeriod[] } };

/** Exceptions sent with `POST loans/:id/schedule` (calculateLoanSchedule / addVariations). */
interface ScheduleExceptions {
  modifiedinstallments?: InstallmentChange[];
  newinstallments?: InstallmentChange[];
  deletedinstallments?: { dueDate: string | Date | number[] | undefined }[];
}

/** Scope of the "pattern" dialog. */
interface PatternDialog {
  periods: SchedulePeriod[];
  enablePrincipal: boolean;
  enableInstallment: boolean;
  months: number[];
  days: number[];
  adjustmentData: {
    fromDate?: Date;
    toDate?: Date;
    principalDue?: number;
    totalInstallmentAmountForPeriod?: number;
    month?: number | string;
    day?: number | string;
  };
  invaliddaterangeerror: boolean;
  submit?: () => void;
  cancel?: () => void;
}

/** Last day of the month when the requested day does not exist (31 → 30 in April). */
function numberOfDays(year: number, month: number, day: number): number {
  const d = new Date(year, month, 0);
  console.log(year, month);
  console.log(d.getDate(), day);
  return d.getDate() < day ? d.getDate() : day;
}
