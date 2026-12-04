import { Directive, inject, viewChild } from '@angular/core';
import { currentApiConfig } from '../../../core/api-config';
import { RichTextComponent } from '../reports-ui';
import { ReportsNavigation, legacyCompare } from '../reports-common';
import { MapperRow, TemplateDetails, TemplateForm, TemplatesApi } from './templates.api';

export interface TemplateKeyGroup {
  entityName: string;
  templateKeys: string[];
}

export const CLIENT_KEYS = [
  '{{client.accountNo}}', '{{client.status.value}}', '{{client.fullname}}',
  '{{client.displayName}}', '{{client.officeName}}', '{{#client.groups}}', '{{/client.groups}}',
];
export const LOAN_KEYS = [
  '{{loan.accountNo}}', '{{loan.status.value}}', '{{loan.loanProductId}}',
  '{{loan.loanProductName}}', '{{loan.loanProductDescription}}',
];
export const REPAYMENT_KEYS = [
  '{{loan.repaymentSchedule.loanTermInDays}}', '{{loan.repaymentSchedule.totalPrincipalDisbursed}}',
  '{{loan.repaymentSchedule.totalPrincipalExpected}}', '{{loan.repaymentSchedule.totalPrincipalPaid}}',
  '{{loan.repaymentSchedule.totalInterestCharged}}', '{{loan.repaymentSchedule.totalFeeChargesCharged}}',
  '{{loan.repaymentSchedule.totalPenaltyChargesCharged}}', '{{loan.repaymentSchedule.totalWaived}}',
  '{{loan.repaymentSchedule.totalWrittenOff}}', '{{loan.repaymentSchedule.totalRepaymentExpected}}',
  '{{loan.repaymentSchedule.totalRepayment}}', '{{loan.repaymentSchedule.totalPaidInAdvance}}',
  '{{loan.repaymentSchedule.totalPaidLate}}', '{{loan.repaymentSchedule.totalOutstanding}}',
];

/** The default first mapper for an entity (client / loan), with this tenant. */
export function defaultMapper(entity: 'client' | 'loan'): MapperRow {
  const tenant = currentApiConfig().tenantId;
  return entity === 'loan'
    ? { mappersorder: 0, mapperskey: 'loan', mappersvalue: 'loans/{{loanId}}?associations=all&tenantIdentifier=' + tenant, defaultAddIcon: 'true' }
    : { mappersorder: 0, mapperskey: 'client', mappersvalue: 'clients/{{clientId}}?tenantIdentifier=' + tenant, defaultAddIcon: 'true' };
}

/**
 * What CreateTemplateController and EditTemplateController share: the template key panels per entity, the mapper
 * rows (advanced options), inserting a key into the editor, and the save body (`mappers` without `defaultAddIcon`,
 * `text` from the editor).
 */
@Directive()
export abstract class TemplateFormBase {
  protected readonly api = inject(TemplatesApi);
  protected readonly nav = inject(ReportsNavigation);
  protected readonly editor = viewChild(RichTextComponent);
  readonly cmp = legacyCompare;

  formData: TemplateForm = {};
  template: TemplateDetails | undefined;
  mappers: MapperRow[] = [];
  advanceOption = 'false';
  templateKeyEntity = '';
  templateEntity: TemplateKeyGroup[] = [];

  protected abstract clientKeys(): void;
  protected abstract loanKeys(): void;

  protected clientGroups(): TemplateKeyGroup[] {
    return [{ entityName: 'Client', templateKeys: [...CLIENT_KEYS] }];
  }

  protected loanGroups(): TemplateKeyGroup[] {
    return [
      { entityName: 'Loan', templateKeys: [...LOAN_KEYS] },
      { entityName: 'Repayment Schedule', templateKeys: [...REPAYMENT_KEYS] },
    ];
  }

  entityChange(entityId: number | null | undefined): void {
    if (entityId !== 0) {
      this.mappers.splice(0, 1, defaultMapper('loan'));
      this.loanKeys();
      this.templateKeyEntity = 'Loan';
    } else {
      this.templateKeyEntity = 'Client';
      this.mappers.splice(0, 1, defaultMapper('client'));
      this.clientKeys();
    }
  }

  templateKeySelected(templateKey: string): void {
    this.editor()?.insertText(templateKey);
  }

  addMapperKeyValue(): void {
    this.mappers.push({ mappersorder: this.mappers.length, mapperskey: '', mappersvalue: '' });
  }

  deleteMapperKeyValue(index: number): void {
    this.mappers.splice(index, 1);
  }

  advanceOptionClick(): void {
    this.advanceOption = this.advanceOption == 'false' ? 'true' : 'false';
  }

  /** AngularJS `{{ object }}` interpolation (compact JSON). */
  toJson(value: unknown): string {
    return JSON.stringify(value);
  }

  protected body(): TemplateForm {
    for (const m of this.mappers) {
      delete m.defaultAddIcon;
    }
    this.formData.mappers = this.mappers;
    this.formData.text = this.editor()?.getData() ?? '';
    return this.formData;
  }
}
