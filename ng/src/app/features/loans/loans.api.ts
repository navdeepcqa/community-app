import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';
import {
  BatchRequest,
  BatchResponse,
  ChargeTemplate,
  ClientCollateralOption,
  CommandResult,
  CreditBureauProductConfig,
  DataTableDetails,
  DataTableInfo,
  EntityDatatableCheckPage,
  GlimChildLoan,
  GlimGroupAccount,
  Guarantor,
  GuarantorAccountTemplate,
  GuarantorTemplate,
  GsimAccount,
  LoanAccount,
  LoanCharge,
  LoanCollateral,
  LoanCollateralTemplate,
  LoanChargeTemplateData,
  LoanDocument,
  LoanNote,
  LoanSchedule,
  LoanTemplate,
  LoanTransaction,
  LoanTransactionTemplate,
  RescheduleRequest,
  RescheduleTemplate,
  StandingInstructionPage,
  StandingInstructionTemplate,
} from './loans.models';
import { QueryParams, QuietObservable } from '../../core/api-url';
import { ResourceHttp, ResourceSpec } from '../../core/resource-http';

/** The Fineract resources of the loan screens (paths and `$resource` parameter defaults of ResourceFactoryProvider.js). */
const R = {
  loan: { path: '/loans/:loanId/:resourceType/:resourceId', defaults: { resourceType: '@resourceType', loanId: '@loanId', resourceId: '@resourceId', limit: '@limit', sqlSearch: '@sqlSearch' } },
  loanAccount: { path: '/loans/:loanId/:resourceType/:chargeId', defaults: { loanId: '@loanId', resourceType: '@resourceType', chargeId: '@chargeId' } },
  loanTrxnsTemplate: { path: '/loans/:loanId/transactions/template', defaults: { loanId: '@loanId' } },
  loanTrxns: { path: '/loans/:loanId/transactions/:transactionId', defaults: { loanId: '@loanId', transactionId: '@transactionId' } },
  loanTemplate: { path: '/loans/:loanId/template', defaults: { loanId: '@loanId' } },
  editDisburse: { path: '/loans/:loanId/disbursements/:disbursementId', defaults: { loanId: '@loanId', disbursementId: '@disbursementId' } },
  addTranches: { path: '/loans/:loanId/disbursements/editDisbursements', defaults: { loanId: '@loanId' } },
  glimLoan: { path: '/loans/glimAccount/:glimId', defaults: { glimId: '@glimId', command: '@command' } },
  glimLoanTemplate: { path: '/loans/glimAccount/:glimId', defaults: { glimId: '@glimId' } },
  charge: { path: '/charges/:chargeId', defaults: { chargeId: '@chargeId' } },
  clientCollateralTemplate: { path: '/clients/:clientId/collaterals/template', defaults: { clientId: '@clientId', prodId: '@prodId' } },
  creditBureauByLoanProduct: { path: '/CreditBureauConfiguration/loanProduct/:loanProductId', defaults: { loanProductId: '@loanProductId' } },
  creditBureauGeneric: { path: '/creditBureauIntegration/creditReport' },
  saveCreditReport: {
    path: '/creditBureauIntegration/saveCreditReport',
    defaults: { apiRequestBodyAsJson: '@apiRequestBodyAsJson', creditBureauId: '@creditBureauId', nationalId: '@nationalId' },
  },
  dataTables: { path: '/datatables/:datatablename/:entityId/:resourceId', defaults: { datatablename: '@datatablename', entityId: '@entityId', resourceId: '@resourceId' } },
  batch: { path: '/batches' },
  guarantor: { path: '/loans/:loanId/guarantors/:templateResource', defaults: { loanId: '@loanId', templateResource: '@templateResource' } },
  guarantorAccount: { path: '/loans/:loanId/guarantors/accounts/template', defaults: { loanId: '@loanId' } },
  clientTemplate: { path: '/clients/template' },
  client: { path: '/clients/:clientId/:anotherresource', defaults: { clientId: '@clientId', anotherresource: '@anotherresource', status: '@status' } },
  variableInstallments: { path: '/loans/:loanId/schedule', defaults: { loanId: '@loanId' } },
  template: { path: '/templates/:templateId/:resourceType', defaults: { templateId: '@templateId', resourceType: '@resourceType' } },
  standingInstruction: { path: '/standinginstructions/:standingInstructionId', defaults: { standingInstructionId: '@standingInstructionId' } },
  standingInstructionTemplate: { path: '/standinginstructions/template' },
  loanDocument: { path: '/loans/:loanId/documents/:documentId', defaults: { loanId: '@loanId', documentId: '@documentId' } },
  loanCollateralTemplate: { path: '/loans/:loanId/collaterals/template', defaults: { loanId: '@loanId' } },
  loanCollateral: { path: '/loan-collateral-management/:collateralId', defaults: { collateralId: '@collateralId' } },
  loanChargeTemplate: { path: '/loans/:loanId/charges/template', defaults: { loanId: '@loanId' } },
  group: { path: '/groups/:groupId/:anotherresource', defaults: { groupId: '@groupId', anotherresource: '@anotherresource' } },
  groupGsimAccounts: { path: '/groups/:groupId/gsimaccounts', defaults: { groupId: '@groupId', parentGSIMAccountNo: '@parentGSIMAccountNo', parentGSIMId: '@parentGSIMId' } },
  groupGlimAccounts: { path: '/groups/:groupId/glimaccounts', defaults: { groupId: '@groupId', parentLoanAccountNo: '@parentLoanAccountNo' } },
  entityDatatableChecks: {
    path: '/entityDatatableChecks/:entityDatatableCheckId/:additionalParam',
    defaults: { entityDatatableCheckId: '@entityDatatableCheckId', additionalParam: '@additionalParam' },
  },
  configuration: { path: '/configurations/:id', defaults: { id: '@id' } },
  reschedule: { path: '/rescheduleloans/:scheduleId', defaults: { scheduleId: '@scheduleId', command: '@command' } },
} satisfies Record<string, ResourceSpec>;

/**
 * Typed Fineract API of the loan screens. Every method sends the request of the legacy `ResourceFactory` action named
 * in its comment (same method, URL, query string and body), so the parameters are passed through as the legacy
 * controllers passed them.
 */
@Injectable({ providedIn: 'root' })
export class LoansApi {
  private readonly rh = inject(ResourceHttp);
  private readonly http = inject(HttpClient);

  // ----- loanResource -----
  /** `loanResource.get` (loan, loan template, charge or collateral of a loan, …). */
  loanGet<T = LoanTemplate>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.loan, params);
  }
  /** `loanResource.getAllNotes`. */
  loanNotes(params: QueryParams): QuietObservable<LoanNote[]> {
    return this.rh.get<LoanNote[]>(R.loan, params);
  }
  /** `loanResource.save` (POST). */
  loanSave<T = CommandResult>(params: QueryParams | null, body: unknown): QuietObservable<T> {
    return this.rh.post<T>(R.loan, params ?? {}, body);
  }
  /** `loanResource.put`. */
  loanPut(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.loan, params, body);
  }
  /** `loanResource.delete`. */
  loanDelete(params: QueryParams, body?: unknown): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.loan, params, body);
  }

  // ----- LoanAccountResource -----
  /** `LoanAccountResource.getLoanAccountDetails`. */
  loanAccount(params: QueryParams): QuietObservable<LoanAccount> {
    return this.rh.get<LoanAccount>(R.loanAccount, params);
  }
  /** `LoanAccountResource.get` (a loan charge). */
  loanAccountCharge(params: QueryParams): QuietObservable<LoanCharge> {
    return this.rh.get<LoanCharge>(R.loanAccount, params);
  }
  /** `LoanAccountResource.save` (loan commands, charge commands). */
  loanAccountSave(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.loanAccount, params, body);
  }
  /** `LoanAccountResource.update`. */
  loanAccountUpdate(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.loanAccount, params, body);
  }
  /** `LoanAccountResource.delete`. */
  loanAccountDelete(params: QueryParams, body?: unknown): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.loanAccount, params, body);
  }

  // ----- transactions -----
  /** `loanTrxnsTemplateResource.get`. */
  transactionTemplate(params: QueryParams): QuietObservable<LoanTransactionTemplate> {
    return this.rh.get<LoanTransactionTemplate>(R.loanTrxnsTemplate, params);
  }
  /** `loanTrxnsResource.get`. */
  transaction(params: QueryParams): QuietObservable<LoanTransaction> {
    return this.rh.get<LoanTransaction>(R.loanTrxns, params);
  }
  /** `loanTrxnsResource.save`. */
  transactionSave(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.loanTrxns, params, body);
  }
  /** `loanTemplateResource.get`. */
  loanActionTemplate(params: QueryParams): QuietObservable<LoanTemplate> {
    return this.rh.get<LoanTemplate>(R.loanTemplate, params);
  }
  /** `LoanEditDisburseResource.update`. */
  editDisbursement(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.editDisburse, params, body);
  }
  /** `LoanAddTranchesResource.update`. */
  editDisbursements(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.addTranches, params, body);
  }

  // ----- GLIM -----
  /** `glimLoan.post` / `glimLoan.save` (both POST). */
  glimCommand(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.glimLoan, params, body);
  }
  /** `glimLoanTemplate.get`. */
  glimChildren(params: QueryParams): QuietObservable<GlimChildLoan[]> {
    return this.rh.get<GlimChildLoan[]>(R.glimLoanTemplate, params);
  }
  /** `groupGLIMAccountResource.get`. */
  groupGlimAccounts(params: QueryParams): QuietObservable<GlimGroupAccount[]> {
    return this.rh.get<GlimGroupAccount[]>(R.groupGlimAccounts, params);
  }
  /** `groupGSIMAccountResource.get`. */
  groupGsimAccounts(params: QueryParams): QuietObservable<GsimAccount[]> {
    return this.rh.get<GsimAccount[]>(R.groupGsimAccounts, params);
  }
  /** `groupResource.get`. */
  group<T>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.group, params);
  }
  /** `batchResource.post`. */
  batch(params: QueryParams | null, requests: BatchRequest[]): QuietObservable<BatchResponse[]> {
    return this.rh.post<BatchResponse[]>(R.batch, params ?? {}, requests);
  }

  // ----- charges, collateral -----
  /** `chargeResource.get`. */
  charge(params: QueryParams): QuietObservable<ChargeTemplate> {
    return this.rh.get<ChargeTemplate>(R.charge, params);
  }
  /** `loanChargeTemplateResource.get`. */
  loanChargeTemplate(params: QueryParams): QuietObservable<LoanChargeTemplateData> {
    return this.rh.get<LoanChargeTemplateData>(R.loanChargeTemplate, params);
  }
  /** `clientcollateralTemplateResource.getAllCollaterals` (action default `prodId: '@prodId'`). */
  clientCollaterals(params: QueryParams): QuietObservable<ClientCollateralOption[]> {
    return this.rh.get<ClientCollateralOption[]>(R.clientCollateralTemplate, params, { prodId: '@prodId' });
  }
  /** `loanCollateralTemplateResource.get`. */
  loanCollateralTemplate(params: QueryParams): QuietObservable<LoanCollateralTemplate> {
    return this.rh.get<LoanCollateralTemplate>(R.loanCollateralTemplate, params);
  }
  /** `loancollateralResource.get`. */
  loanCollateral(params: QueryParams): QuietObservable<LoanCollateral> {
    return this.rh.get<LoanCollateral>(R.loanCollateral, params);
  }

  // ----- guarantors -----
  /** `guarantorResource.get`. */
  guarantor<T = GuarantorTemplate>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.guarantor, params);
  }
  /** `guarantorResource.save`. */
  guarantorSave(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.guarantor, params, body);
  }
  /** `guarantorResource.update`. */
  guarantorUpdate(params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.guarantor, params, body);
  }
  /** `guarantorResource.delete` (action default `guarantorFundingId: '@guarantorFundingId'`). */
  guarantorDelete(params: QueryParams, body?: unknown): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.guarantor, params, body, { guarantorFundingId: '@guarantorFundingId' });
  }
  /** `guarantorAccountResource.get` (action default `clientId: '@clientId'`). */
  guarantorAccounts(params: QueryParams): QuietObservable<GuarantorAccountTemplate> {
    return this.rh.get<GuarantorAccountTemplate>(R.guarantorAccount, params, { clientId: '@clientId' });
  }
  /** `clientTemplateResource.get`. */
  clientTemplate<T>(params: QueryParams = {}): QuietObservable<T> {
    return this.rh.get<T>(R.clientTemplate, params);
  }
  /** `clientResource.getAllClientsWithoutLimit` / `clientResource.get`. */
  clients<T>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.client, params);
  }
  /** `clientResource.getAllClients` (action defaults `limit: 1000`, `status: '@status'`). */
  clientsLimited<T>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.client, params, { limit: 1000, status: '@status' });
  }

  // ----- schedule -----
  /** `variableinstallments.validate` / `.addVariations` / `.deleteVariations`. */
  scheduleCommand<T = LoanSchedule>(command: 'calculateLoanSchedule' | 'addVariations' | 'deleteVariations', params: QueryParams, body?: unknown): QuietObservable<T> {
    return this.rh.post<T>(R.variableInstallments, params, body, { command });
  }

  // ----- reschedule -----
  /** `loanRescheduleResource.get` / `.template`. */
  reschedule<T = RescheduleRequest>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.reschedule, params);
  }
  /** `loanRescheduleResource.preview` (action default `command: 'previewLoanReschedule'`). */
  reschedulePreview(params: QueryParams): QuietObservable<LoanSchedule> {
    return this.rh.get<LoanSchedule>(R.reschedule, params, { command: 'previewLoanReschedule' });
  }
  /** `loanRescheduleResource.put` / `.approve` / `.reject` (all POST with their `command`). */
  rescheduleCommand(command: 'reschedule' | 'approve' | 'reject', params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return this.rh.post<CommandResult>(R.reschedule, params, body, { command });
  }
  /** `loanRescheduleResource.template`. */
  rescheduleTemplate(params: QueryParams): QuietObservable<RescheduleTemplate> {
    return this.rh.get<RescheduleTemplate>(R.reschedule, params);
  }

  // ----- data tables, entity checks, configuration -----
  /** `DataTablesResource.getAllDataTables`. */
  dataTables(params: QueryParams): QuietObservable<DataTableInfo[]> {
    return this.rh.get<DataTableInfo[]>(R.dataTables, params);
  }
  /** `DataTablesResource.getTableDetails`. */
  dataTableDetails(params: QueryParams): QuietObservable<DataTableDetails> {
    return this.rh.get<DataTableDetails>(R.dataTables, params);
  }
  /** `DataTablesResource.save` (POST) / `.update` (PUT). */
  dataTableWrite(action: 'save' | 'update', params: QueryParams, body: unknown): QuietObservable<CommandResult> {
    return action === 'save' ? this.rh.post<CommandResult>(R.dataTables, params, body) : this.rh.put<CommandResult>(R.dataTables, params, body);
  }
  /** `DataTablesResource.delete`. */
  dataTableDelete(params: QueryParams, body?: unknown): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.dataTables, params, body);
  }
  /** `entityDatatableChecksResource.getAll`. */
  entityDatatableChecks(params: QueryParams): QuietObservable<EntityDatatableCheckPage> {
    return this.rh.get<EntityDatatableCheckPage>(R.entityDatatableChecks, params);
  }
  /** `configurationResource.get`. */
  configurations<T>(params: QueryParams = {}): QuietObservable<T> {
    return this.rh.get<T>(R.configuration, params);
  }

  // ----- documents, standing instructions, templates, credit bureau -----
  /** `LoanDocumentResource.getLoanDocuments`. */
  loanDocuments(params: QueryParams): QuietObservable<LoanDocument[]> {
    return this.rh.get<LoanDocument[]>(R.loanDocument, params);
  }
  /** `LoanDocumentResource.delete`. */
  loanDocumentDelete(params: QueryParams, body?: unknown): QuietObservable<CommandResult> {
    return this.rh.delete<CommandResult>(R.loanDocument, params, body);
  }
  /** `standingInstructionTemplateResource.get`. */
  standingInstructionTemplate(params: QueryParams): QuietObservable<StandingInstructionTemplate> {
    return this.rh.get<StandingInstructionTemplate>(R.standingInstructionTemplate, params);
  }
  /** `standingInstructionResource.search`. */
  standingInstructions(params: QueryParams): QuietObservable<StandingInstructionPage> {
    return this.rh.get<StandingInstructionPage>(R.standingInstruction, params);
  }
  /** `standingInstructionResource.cancel` (PUT, action default `command: 'delete'`). */
  standingInstructionCancel(params: QueryParams): QuietObservable<CommandResult> {
    return this.rh.put<CommandResult>(R.standingInstruction, params, undefined, { command: 'delete' });
  }
  /** `templateResource.get`. */
  templates<T>(params: QueryParams): QuietObservable<T> {
    return this.rh.get<T>(R.template, params);
  }
  /** `creditBureauByLoanProductId.get`. */
  creditBureauForProduct(params: QueryParams): QuietObservable<CreditBureauProductConfig> {
    return this.rh.get<CreditBureauProductConfig>(R.creditBureauByLoanProduct, params);
  }
  /** `creditBureauGeneric.post`. */
  creditReport<T>(params: QueryParams, body: unknown): QuietObservable<T> {
    return this.rh.post<T>(R.creditBureauGeneric, params, body);
  }
  /** `saveCreditReport.post`. */
  saveCreditReport<T>(params: QueryParams, body: unknown): QuietObservable<T> {
    return this.rh.post<T>(R.saveCreditReport, params, body);
  }

  /**
   * ng-file-upload `Upload.upload({url, data})`: multipart/form-data POST with one part per defined field, in order
   * (File parts keep their file name).
   */
  upload<T = CommandResult>(path: string, data: Record<string, string | Blob | null | undefined>): Observable<T> {
    const body = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined || value === null) {
        continue;
      }
      if (value instanceof Blob) {
        body.append(key, value, (value as File).name);
      } else {
        body.append(key, String(value));
      }
    }
    return this.http.post<T>(`${API_VERSION_PATH}${path}`, body);
  }

  /** `$http.post(templates/:id?loanId=…)`: the rendered screen report (HTML text). */
  renderTemplate(templateId: string | number, loanId: string | number | null | undefined): Observable<string> {
    return this.http.post(`${API_VERSION_PATH}/templates/${templateId}?loanId=${loanId}`, {}, { responseType: 'text' });
  }
}
