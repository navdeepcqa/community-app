import { ChangeDetectionStrategy, Component, Input, NO_ERRORS_SCHEMA, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../../admin-system/legacy-modal';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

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
export class AdjustRepaymentScheduleComponent extends LegacyScreen implements OnInit {
  @Input() accountId?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly patternTpl = viewChild.required<TemplateRef<Any>>('tpl_pattern');
  private readonly resetTpl = viewChild.required<TemplateRef<Any>>('tpl_resetschedule');
  formData: Any = {};
  enablePrincipal = false;
  enableInstallment = false;
  newinstallments: Any[] = [];
  deletedinstallments: Any[] = [];
  modifiedinstallments: Any[] = [];
  days: number[] = Array.from({ length: 31 }, (_, i) => i + 1);
  months: number[] = Array.from({ length: 12 }, (_, i) => i + 1);
  loandetails: Any;
  decimals: Any;
  restrictDate: Any = undefined;
  visitValidation: Any;

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.newinstallments.splice(0);
    this.deletedinstallments.splice(0);
    this.modifiedinstallments.splice(0);
    this.resourceFactory.LoanAccountResource.getLoanAccountDetails({ loanId: this.accountId, associations: 'repaymentSchedule', exclude: 'guarantors' }).subscribe(
      (data: Any) => {
        this.loandetails = data;
        this.decimals = data.currency.decimalPlaces;
        const periods = data.repaymentSchedule.periods;
        let i = 0;
        while (i < periods.length) {
          if (periods[i].period) {
            const p = periods[i];
            p.dueDate = new Date(p.dueDate);
            p.originalDueDate = p.dueDate;
            p.oroginalPrincipalDue = p.principalDue;
            p.originaltotalInstallmentAmountForPeriod = p.totalInstallmentAmountForPeriod;
            p.formattedDueDate = this.dateFilter(p.dueDate, this.df);
            i++;
          } else {
            periods.splice(i, 1);
          }
        }
        if (data.interestType.code == 'interestType.flat') {
          this.enablePrincipal = true;
          this.enableInstallment = false;
        } else if (data.interestType.code == 'interestType.declining.balance') {
          if (data.amortizationType.code == 'amortizationType.equal.principal') {
            this.enablePrincipal = true;
          } else if (data.amortizationType.code == 'amortizationType.equal.installments') {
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
    const ctx: Any = {
      periods: this.loandetails.repaymentSchedule.periods,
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
          const t1 = ad.fromDate.getTime();
          let t2 = ad.fromDate.getTime();
          if (ad.toDate) {
            t2 = ad.toDate.getTime();
            if (t1 > t2) {
              ctx.invaliddaterangeerror = true;
              return;
            }
          }
          ctx.invaliddaterangeerror = false;
          ref.close(ad);
          for (const i in this.loandetails.repaymentSchedule.periods) {
            const p = this.loandetails.repaymentSchedule.periods[i];
            if (p.dueDate.getTime() >= t1 && p.dueDate.getTime() <= t2) {
              if (ctx.enableInstallment && ad.totalInstallmentAmountForPeriod) {
                p.totalInstallmentAmountForPeriod = ad.totalInstallmentAmountForPeriod;
              } else if (ctx.enablePrincipal && ad.principalDue) {
                p.principalDue = ad.principalDue;
              }
              if (ad.month || ad.day) {
                const tempDate = new Date(p.dueDate);
                if (ad.month) {
                  tempDate.setMonth(parseInt(ad.month) + p.dueDate.getMonth());
                }
                if (ad.day) {
                  const uiday = parseInt(ad.day);
                  tempDate.setDate(numberOfDays(tempDate.getFullYear(), tempDate.getMonth() + 1, uiday));
                }
                p.dueDate = new Date(tempDate);
                p.formattedDueDate = this.dateFilter(p.dueDate, this.df);
              }
            }
          }
        },
        cancel: () => ref.dismiss('cancel'),
      }),
    });
  }

  addInstallment(index: number): void {
    const installment = {};
    this.loandetails.repaymentSchedule.periods.splice(index + 1, 0, installment);
    this.newinstallments.push(installment);
  }

  deleteInstallment(index: number): void {
    const periods = this.loandetails.repaymentSchedule.periods;
    if (periods[index].period) {
      this.deletedinstallments.push({ dueDate: this.dateFilter(periods[index].dueDate, this.df) });
    } else {
      const i = this.newinstallments.indexOf(periods[index]);
      if (i >= 0) {
        this.newinstallments.splice(i, 1);
      }
    }
    periods.splice(index, 1);
  }

  private getNewInstallments(): Any[] {
    return this.newinstallments.map((n: Any) => {
      const t: Any = { dueDate: this.dateFilter(n.dueDate, this.df) };
      if (this.enablePrincipal) t.principal = n.principalDue;
      if (this.enableInstallment) t.installmentAmount = n.totalInstallmentAmountForPeriod;
      return t;
    });
  }

  private constructRequestData(): Any {
    const exceptions: Any = {};
    const modified = this.getUpdatedInstallments();
    if (modified.length > 0) exceptions.modifiedinstallments = modified;
    const newinstalls = this.getNewInstallments();
    if (newinstalls.length > 0) exceptions.newinstallments = newinstalls;
    if (this.deletedinstallments.length > 0) exceptions.deletedinstallments = this.deletedinstallments;
    return exceptions;
  }

  private getUpdatedInstallments(): Any[] {
    const modified: Any[] = [];
    let modifiedIndex = 0;
    this.modifiedinstallments.splice(0);
    for (const i in this.loandetails.repaymentSchedule.periods) {
      const p = this.loandetails.repaymentSchedule.periods[i];
      if (!p.period) continue;
      const dateModified = p.originalDueDate.getTime() != p.dueDate.getTime();
      if (!p.principalDue) p.principalDue = 0;
      const principalModified = p.oroginalPrincipalDue != p.principalDue;
      if (!p.totalInstallmentAmountForPeriod) p.totalInstallmentAmountForPeriod = 0;
      const installmentModified = p.originaltotalInstallmentAmountForPeriod != p.totalInstallmentAmountForPeriod;
      if (dateModified || principalModified || installmentModified) {
        const modifiedInstallment: Any = {};
        this.modifiedinstallments.push({});
        modifiedInstallment.dueDate = this.dateFilter(p.originalDueDate, this.df);
        this.modifiedinstallments[modifiedIndex].dueDate = p.originalDueDate;
        if (dateModified) {
          modifiedInstallment.modifiedDueDate = this.dateFilter(p.dueDate, this.df);
          this.modifiedinstallments[modifiedIndex].modifiedDueDate = p.dueDate;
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
          this.resourceFactory.variableinstallments.deleteVariations({ loanId: this.accountId }).subscribe(() => {
            ref.close('Close');
            this.loadData();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  private validateBeforesendingdata(): boolean {
    return this.loandetails.repaymentSchedule.periods.some((p: Any) => !p.dueDate);
  }

  validate(): Any {
    if (this.validateBeforesendingdata()) return true;
    this.formData.exceptions = this.constructRequestData();
    const ex = this.formData.exceptions;
    if (!ex.modifiedinstallments && !ex.newinstallments && !ex.deletedinstallments) {
      return undefined;
    }
    this.formData.locale = this.localeCode;
    this.formData.dateFormat = this.df;
    this.resourceFactory.variableinstallments.validate({ loanId: this.accountId }, this.formData).subscribe((data: Any) => {
      for (const i in data.periods) {
        const vp = data.periods[i];
        let index: Any = -1;
        const date = new Date(vp.dueDate);
        for (const j in this.modifiedinstallments) {
          const mi = this.modifiedinstallments[j];
          if (mi.dueDate && mi.dueDate.getTime() == date.getTime()) {
            index = j;
            break;
          }
          if (mi.modifiedDueDate && mi.modifiedDueDate.getTime() == date.getTime()) {
            index = j;
            break;
          }
        }
        vp.dueDate = date;
        if (index > -1) {
          const mi = this.modifiedinstallments[index];
          vp.originalDueDate = mi.modifiedDueDate ? mi.dueDate : vp.dueDate;
          vp.oroginalPrincipalDue = mi.principal ? mi.oroginalPrincipalDue : vp.principalDue;
          vp.originaltotalInstallmentAmountForPeriod = mi.installmentAmount ? mi.originaltotalInstallmentAmountForPeriod : vp.totalInstallmentAmountForPeriod;
        } else {
          vp.originalDueDate = vp.dueDate;
          vp.oroginalPrincipalDue = vp.principalDue;
          vp.originaltotalInstallmentAmountForPeriod = vp.totalInstallmentAmountForPeriod;
        }
        vp.formattedDueDate = this.dateFilter(vp.dueDate, this.df);
      }
      this.loandetails.repaymentSchedule = data;
    });
    return undefined;
  }

  submit(): void {
    this.formData.locale = this.localeCode;
    this.formData.dateFormat = this.df;
    this.formData.exceptions = this.constructRequestData();
    this.resourceFactory.variableinstallments.addVariations({ loanId: this.accountId }, this.formData).subscribe((data: Any) => {
      this.location.path('/viewloanaccount/' + data.loanId);
    });
  }
}

/** Last day of the month when the requested day does not exist (31 → 30 in April). */
function numberOfDays(year: number, month: number, day: number): number {
  const d = new Date(year, month, 0);
  console.log(year, month);
  console.log(d.getDate(), day);
  return d.getDate() < day ? d.getDate() : day;
}
